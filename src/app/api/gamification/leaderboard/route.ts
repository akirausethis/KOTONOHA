import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { computeRankFromXp } from "@/lib/gamification/rules";

export async function GET(req: NextRequest) {
  const period = req.nextUrl.searchParams.get("period") === "monthly" ? "monthly_xp" : "weekly_xp";
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  const { data, error } = await admin
    .from("public_leaderboard")
    .select("*")
    .order(period, { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const entries = (data ?? []).map((row, idx) => ({
    rankPosition: idx + 1,
    displayName: row.display_name,
    jlptTarget: row.current_jlpt_target,
    weeklyXp: row.weekly_xp,
    monthlyXp: row.monthly_xp,
    totalXp: row.total_xp,
    learnerRank: computeRankFromXp(row.total_xp).title,
  }));

  return NextResponse.json({ entries });
}
