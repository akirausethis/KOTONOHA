import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { computeRankFromXp } from "@/lib/gamification/rules";
import { ensureUserGamificationRows, getAuthenticatedUser } from "@/lib/learning/server";

export async function GET() {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  await ensureUserGamificationRows(user.id);

  const [{ data: profile }, { data: xp }, { data: streak }, { count: achCount }] =
    await Promise.all([
      admin.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      admin.from("user_xp").select("*").eq("user_id", user.id).maybeSingle(),
      admin.from("user_streaks").select("*").eq("user_id", user.id).maybeSingle(),
      admin
        .from("user_achievements")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
    ]);

  const totalXp = xp?.total_xp ?? 0;
  return NextResponse.json({
    profile,
    xp: {
      totalXp,
      weeklyXp: xp?.weekly_xp ?? 0,
      monthlyXp: xp?.monthly_xp ?? 0,
      rank: computeRankFromXp(totalXp),
    },
    streak,
    unlockedAchievementsCount: achCount ?? 0,
  });
}
