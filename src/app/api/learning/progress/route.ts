import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { awardServerXpAndStreak, getAuthenticatedUser } from "@/lib/learning/server";

const ProgressSchema = z.object({
  action: z.enum([
    "complete_quiz",
    "complete_reading",
    "complete_writing",
    "update_profile",
    "enroll_srs_items",
  ]),
  quizMode: z.string().optional(),
  jlptLevel: z.string().optional(),
  totalQuestions: z.number().int().positive().optional(),
  correctAnswers: z.number().int().nonnegative().optional(),
  durationSeconds: z.number().int().nonnegative().optional(),
  readingSlug: z.string().optional(),
  writingCharacter: z.string().max(10).optional(),
  profileUpdates: z
    .object({
      display_name: z.string().min(1).max(60).optional(),
      current_jlpt_target: z.enum(["N5", "N4", "N3", "N2", "N1"]).optional(),
      initial_level_assessed: z
        .enum(["Pemula", "Kana", "N5", "N4", "N3", "N2", "N1"])
        .optional(),
      daily_goal_minutes: z.number().int().min(5).max(180).optional(),
      daily_goal_xp: z.number().int().min(10).max(1000).optional(),
      timezone: z.string().max(64).optional(),
      show_furigana: z.boolean().optional(),
      show_romaji: z.boolean().optional(),
      leaderboard_opt_in: z.boolean().optional(),
      onboarding_completed: z.boolean().optional(),
    })
    .optional(),
  srsItems: z
    .array(
      z.object({
        itemType: z.enum(["hiragana", "katakana", "kanji", "vocabulary", "grammar"]),
        itemId: z.number().int().positive(),
      })
    )
    .max(50)
    .optional(),
});

export async function GET() {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  const [{ data: quizAttempts }, { data: activityLogs }, { data: srsSummary }] =
    await Promise.all([
      admin
        .from("quiz_attempts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(25),
      admin
        .from("daily_activity_logs")
        .select("*")
        .eq("user_id", user.id)
        .order("activity_date", { ascending: false })
        .limit(30),
      admin
        .from("srs_cards")
        .select("item_type, status, lapses, reps, stability")
        .eq("user_id", user.id),
    ]);

  return NextResponse.json({
    quizAttempts: quizAttempts ?? [],
    activityLogs: activityLogs ?? [],
    srsSummary: srsSummary ?? [],
  });
}

export async function POST(req: NextRequest) {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }
  const parsed = ProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Input progres tidak valid.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (d.action === "update_profile" && d.profileUpdates) {
    const { data, error } = await admin
      .from("profiles")
      .upsert(
        { id: user.id, ...d.profileUpdates, updated_at: new Date().toISOString() },
        { onConflict: "id" }
      )
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ profile: data });
  }

  if (d.action === "enroll_srs_items" && d.srsItems?.length) {
    const nowIso = new Date().toISOString();
    const rows = d.srsItems.map((it) => ({
      user_id: user.id,
      item_type: it.itemType,
      item_id: it.itemId,
      status: "new",
      due: nowIso,
    }));
    const { error } = await admin
      .from("srs_cards")
      .upsert(rows, { onConflict: "user_id,item_type,item_id", ignoreDuplicates: true });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ enrolled: rows.length });
  }

  if (d.action === "complete_quiz") {
    const total = d.totalQuestions ?? 1;
    const correct = Math.min(total, d.correctAnswers ?? 0);
    const scorePct = Math.round((correct / total) * 100);
    await admin.from("quiz_attempts").insert({
      user_id: user.id,
      quiz_mode: d.quizMode ?? "umum",
      jlpt_level: d.jlptLevel ?? "N5",
      total_questions: total,
      correct_answers: correct,
      score_pct: scorePct,
      duration_seconds: d.durationSeconds ?? null,
    });
    const gamification = await awardServerXpAndStreak({
      userId: user.id,
      activity: "quiz_complete",
      reason: `Menyelesaikan kuis ${d.quizMode ?? "latihan"} (${scorePct}%)`,
      accuracyPct: scorePct,
    });
    return NextResponse.json({ scorePct, gamification });
  }

  if (d.action === "complete_reading") {
    const total = d.totalQuestions ?? 1;
    const correct = Math.min(total, d.correctAnswers ?? 0);
    const scorePct = Math.round((correct / total) * 100);
    const gamification = await awardServerXpAndStreak({
      userId: user.id,
      activity: "reading_complete",
      reason: `Menyelesaikan latihan membaca ${d.readingSlug ?? ""}`,
      accuracyPct: scorePct,
      referenceType: "reading",
      referenceId: d.readingSlug,
    });
    return NextResponse.json({ scorePct, gamification });
  }

  if (d.action === "complete_writing") {
    const gamification = await awardServerXpAndStreak({
      userId: user.id,
      activity: "writing_practice",
      reason: `Menyelesaikan latihan menulis karakter ${d.writingCharacter ?? ""}`,
      itemCount: d.totalQuestions ?? 1,
      referenceType: "writing",
      referenceId: d.writingCharacter,
    });
    return NextResponse.json({ gamification });
  }

  return NextResponse.json({ ok: true });
}
