import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  computeRankFromXp,
  computeUpdatedStreak,
  getLocalDateString,
  calculateServerXp,
  type XpActivityType,
} from "@/lib/gamification/rules";
import {
  createInitialFsrsCard,
  dbRowToFsrsCard,
  scheduleNextReview,
} from "@/lib/srs/fsrs";
import type {
  LearningItemType,
  RecallRating,
  SrsCardRow,
} from "@/lib/types/japanese";

export async function getAuthenticatedUser() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { user: null, supabase: null };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { user, supabase };
}

export async function ensureUserGamificationRows(userId: string) {
  const admin = createAdminSupabaseClient();
  if (!admin) return;
  await Promise.all([
    admin.from("profiles").upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true }),
    admin.from("user_xp").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true }),
    admin.from("user_streaks").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true }),
  ]);
}

export async function awardServerXpAndStreak(params: {
  userId: string;
  activity: XpActivityType;
  reason: string;
  accuracyPct?: number;
  itemCount?: number;
  referenceType?: string;
  referenceId?: string;
  idempotencyKey?: string;
}) {
  const admin = createAdminSupabaseClient();
  if (!admin) return { xpAwarded: 0, totalXp: 0, streak: 0 };

  await ensureUserGamificationRows(params.userId);

  const [{ data: profile }, { data: xpRow }, { data: streakRow }] =
    await Promise.all([
      admin.from("profiles").select("timezone").eq("id", params.userId).maybeSingle(),
      admin.from("user_xp").select("*").eq("user_id", params.userId).maybeSingle(),
      admin.from("user_streaks").select("*").eq("user_id", params.userId).maybeSingle(),
    ]);

  const timezone = profile?.timezone ?? "Asia/Jakarta";
  const todayLocal = getLocalDateString(new Date(), timezone);

  const { data: todayAct } = await admin
    .from("daily_activity_logs")
    .select("*")
    .eq("user_id", params.userId)
    .eq("activity_date", todayLocal)
    .maybeSingle();

  const xpAwarded = calculateServerXp({
    activity: params.activity,
    accuracyPct: params.accuracyPct,
    itemCount: params.itemCount,
    dailyXpEarnedSoFar: todayAct?.xp_earned ?? 0,
  });

  if (params.idempotencyKey) {
    const { data: existing } = await admin
      .from("xp_transactions")
      .select("id")
      .eq("user_id", params.userId)
      .eq("idempotency_key", params.idempotencyKey)
      .maybeSingle();
    if (existing) {
      return {
        xpAwarded: 0,
        totalXp: xpRow?.total_xp ?? 0,
        streak: streakRow?.current_streak ?? 0,
      };
    }
  }

  await admin.from("xp_transactions").insert({
    user_id: params.userId,
    amount: xpAwarded,
    reason: params.reason,
    reference_type: params.referenceType ?? params.activity,
    reference_id: params.referenceId ?? null,
    idempotency_key: params.idempotencyKey ?? null,
  });

  const nextTotalXp = (xpRow?.total_xp ?? 0) + xpAwarded;
  const nextRank = computeRankFromXp(nextTotalXp);

  await admin
    .from("user_xp")
    .update({
      total_xp: nextTotalXp,
      weekly_xp: (xpRow?.weekly_xp ?? 0) + xpAwarded,
      monthly_xp: (xpRow?.monthly_xp ?? 0) + xpAwarded,
      current_level: nextRank.level,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", params.userId);

  const nextStreak = computeUpdatedStreak({
    currentStreak: streakRow?.current_streak ?? 0,
    longestStreak: streakRow?.longest_streak ?? 0,
    lastActiveLocalDate: streakRow?.last_active_local_date ?? null,
    todayLocalDate: todayLocal,
  });

  await admin
    .from("user_streaks")
    .update({
      current_streak: nextStreak.currentStreak,
      longest_streak: nextStreak.longestStreak,
      last_active_local_date: nextStreak.lastActiveLocalDate,
      timezone,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", params.userId);

  await admin.from("daily_activity_logs").upsert(
    {
      user_id: params.userId,
      activity_date: todayLocal,
      xp_earned: (todayAct?.xp_earned ?? 0) + xpAwarded,
      reviews_completed:
        (todayAct?.reviews_completed ?? 0) +
        (params.activity === "srs_review" ? params.itemCount ?? 1 : 0),
      lessons_completed:
        (todayAct?.lessons_completed ?? 0) +
        (params.activity === "lesson_complete" ? 1 : 0),
      minutes_studied: (todayAct?.minutes_studied ?? 0) + 1,
    },
    { onConflict: "user_id,activity_date" }
  );

  // Sync adaptive daily missions & measurable achievements
  await syncMissionsAndAchievements(admin, params.userId, todayLocal, params.activity, params.itemCount ?? 1);

  return {
    xpAwarded,
    totalXp: nextTotalXp,
    rank: nextRank,
    streak: nextStreak.currentStreak,
  };
}

async function syncMissionsAndAchievements(
  admin: NonNullable<ReturnType<typeof createAdminSupabaseClient>>,
  userId: string,
  todayLocal: string,
  activity: XpActivityType,
  incrementBy: number
) {
  // Ensure today's missions exist
  const { data: missions } = await admin.from("daily_missions").select("*");
  if (missions && missions.length > 0) {
    const missionMap: Record<XpActivityType, string[]> = {
      srs_review: ["review_vocab"],
      lesson_complete: ["practice_kana", "learn_kanji"],
      quiz_complete: ["practice_kana", "complete_grammar"],
      reading_complete: ["complete_reading"],
      writing_practice: ["learn_kanji"],
      mission_claim: [],
    };
    const matchingTypes = missionMap[activity] ?? [];
    for (const m of missions) {
      await admin.from("user_daily_missions").upsert(
        {
          user_id: userId,
          mission_id: m.id,
          mission_date: todayLocal,
        },
        { onConflict: "user_id,mission_id,mission_date", ignoreDuplicates: true }
      );
      if (matchingTypes.includes(m.mission_type)) {
        const { data: udm } = await admin
          .from("user_daily_missions")
          .select("*")
          .eq("user_id", userId)
          .eq("mission_id", m.id)
          .eq("mission_date", todayLocal)
          .maybeSingle();
        if (udm && !udm.is_completed) {
          const nextProg = Math.min(m.target_count, udm.current_progress + incrementBy);
          await admin
            .from("user_daily_missions")
            .update({
              current_progress: nextProg,
              is_completed: nextProg >= m.target_count,
              completed_at: nextProg >= m.target_count ? new Date().toISOString() : null,
            })
            .eq("id", udm.id);
        }
      }
    }
  }

  // Evaluate measurable achievements
  const [{ data: achList }, { data: unlocked }, { data: xp }, { data: streak }, { count: revCount }, { count: kanjiCards }, { count: vocabCards }] =
    await Promise.all([
      admin.from("achievements").select("*"),
      admin.from("user_achievements").select("achievement_id").eq("user_id", userId),
      admin.from("user_xp").select("total_xp").eq("user_id", userId).maybeSingle(),
      admin.from("user_streaks").select("current_streak").eq("user_id", userId).maybeSingle(),
      admin.from("review_logs").select("id", { count: "exact", head: true }).eq("user_id", userId),
      admin.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("item_type", "kanji"),
      admin.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("item_type", "vocabulary"),
    ]);

  const unlockedSet = new Set((unlocked ?? []).map((u) => u.achievement_id));
  for (const a of achList ?? []) {
    if (unlockedSet.has(a.id)) continue;
    let currentVal = 0;
    if (a.criteria_type === "total_xp") currentVal = xp?.total_xp ?? 0;
    else if (a.criteria_type === "streak_days") currentVal = streak?.current_streak ?? 0;
    else if (a.criteria_type === "total_reviews") currentVal = revCount ?? 0;
    else if (a.criteria_type === "kanji_cards_seen") currentVal = kanjiCards ?? 0;
    else if (a.criteria_type === "vocab_cards_seen") currentVal = vocabCards ?? 0;

    if (currentVal >= a.criteria_threshold) {
      await admin
        .from("user_achievements")
        .upsert(
          { user_id: userId, achievement_id: a.id },
          { onConflict: "user_id,achievement_id", ignoreDuplicates: true }
        );
    }
  }
}

export async function submitFsrsCardReview(params: {
  userId: string;
  itemType: LearningItemType;
  itemId: number;
  rating: RecallRating;
  responseMs?: number;
}) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    throw new Error("Admin Supabase client tidak tersedia.");
  }

  const now = new Date();
  const { data: existing } = await admin
    .from("srs_cards")
    .select("*")
    .eq("user_id", params.userId)
    .eq("item_type", params.itemType)
    .eq("item_id", params.itemId)
    .maybeSingle();

  const currentFsrsCard = existing
    ? dbRowToFsrsCard(existing as SrsCardRow)
    : createInitialFsrsCard(now);

  const scheduled = scheduleNextReview(currentFsrsCard, params.rating, now);
  const nextCard = scheduled.card;

  const { data: savedCard, error: upsertErr } = await admin
    .from("srs_cards")
    .upsert(
      {
        user_id: params.userId,
        item_type: params.itemType,
        item_id: params.itemId,
        status: scheduled.statusAfter,
        due: nextCard.due.toISOString(),
        stability: nextCard.stability,
        difficulty: nextCard.difficulty,
        elapsed_days: nextCard.elapsed_days,
        scheduled_days: nextCard.scheduled_days,
        learning_steps: nextCard.learning_steps,
        reps: nextCard.reps,
        lapses: nextCard.lapses,
        last_review: now.toISOString(),
        updated_at: now.toISOString(),
      },
      { onConflict: "user_id,item_type,item_id" }
    )
    .select("*")
    .single();

  if (upsertErr) throw upsertErr;

  await admin.from("review_logs").insert({
    user_id: params.userId,
    card_id: savedCard.id,
    item_type: params.itemType,
    item_id: params.itemId,
    rating: params.rating,
    state_before: scheduled.statusBefore,
    state_after: scheduled.statusAfter,
    stability_after: nextCard.stability,
    difficulty_after: nextCard.difficulty,
    scheduled_days: nextCard.scheduled_days,
    elapsed_days: nextCard.elapsed_days,
    response_ms: params.responseMs ?? null,
    reviewed_at: now.toISOString(),
  });

  const gamification = await awardServerXpAndStreak({
    userId: params.userId,
    activity: "srs_review",
    reason: `Ulasan FSRS (${params.itemType} #${params.itemId})`,
    itemCount: 1,
    referenceType: params.itemType,
    referenceId: String(params.itemId),
  });

  return { card: savedCard, gamification };
}
