import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getLocalDateString } from "@/lib/gamification/rules";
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
  const { data: profile } = await admin
    .from("profiles")
    .select("timezone, current_jlpt_target")
    .eq("id", user.id)
    .maybeSingle();

  const todayLocal = getLocalDateString(new Date(), profile?.timezone ?? "Asia/Jakarta");

  const { data: missions } = await admin.from("daily_missions").select("*").order("id");
  for (const m of missions ?? []) {
    await admin.from("user_daily_missions").upsert(
      { user_id: user.id, mission_id: m.id, mission_date: todayLocal },
      { onConflict: "user_id,mission_id,mission_date", ignoreDuplicates: true }
    );
  }

  const { data: userMissions } = await admin
    .from("user_daily_missions")
    .select("*, mission:mission_id(*)")
    .eq("user_id", user.id)
    .eq("mission_date", todayLocal)
    .order("mission_id");

  return NextResponse.json({ date: todayLocal, missions: userMissions ?? [] });
}
