import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser, ensureUserGamificationRows } from "@/lib/learning/server";
import { computeRankFromXp, getLocalDateString } from "@/lib/gamification/rules";

export async function GET() {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase admin belum siap." }, { status: 503 });
  }

  await ensureUserGamificationRows(user.id);
  const nowIso = new Date().toISOString();

  const [{ data: profile }, { data: xpRow }, { data: streakRow }, { count: dueCount }, { data: weakCards }] =
    await Promise.all([
      admin.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      admin.from("user_xp").select("*").eq("user_id", user.id).maybeSingle(),
      admin.from("user_streaks").select("*").eq("user_id", user.id).maybeSingle(),
      admin
        .from("srs_cards")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .neq("status", "suspended")
        .lte("due", nowIso),
      admin
        .from("srs_cards")
        .select("*")
        .eq("user_id", user.id)
        .gt("lapses", 0)
        .order("lapses", { ascending: false })
        .limit(6),
    ]);

  const tz = profile?.timezone ?? "Asia/Jakarta";
  const todayLocal = getLocalDateString(new Date(), tz);

  const [{ data: todayActivity }, { data: missions }] = await Promise.all([
    admin
      .from("daily_activity_logs")
      .select("*")
      .eq("user_id", user.id)
      .eq("activity_date", todayLocal)
      .maybeSingle(),
    admin
      .from("user_daily_missions")
      .select("*, mission:mission_id(*)")
      .eq("user_id", user.id)
      .eq("mission_date", todayLocal),
  ]);

  const totalXp = xpRow?.total_xp ?? 0;
  const rank = computeRankFromXp(totalXp);

  return NextResponse.json({
    profile,
    xp: {
      totalXp,
      weeklyXp: xpRow?.weekly_xp ?? 0,
      monthlyXp: xpRow?.monthly_xp ?? 0,
      rank,
    },
    streak: streakRow,
    dueCardsCount: dueCount ?? 0,
    weakCards: weakCards ?? [],
    todayActivity: todayActivity ?? {
      activity_date: todayLocal,
      xp_earned: 0,
      reviews_completed: 0,
      lessons_completed: 0,
      minutes_studied: 0,
    },
    missions: missions ?? [],
  });
}
