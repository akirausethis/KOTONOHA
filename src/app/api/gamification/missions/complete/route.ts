import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { awardServerXpAndStreak, getAuthenticatedUser } from "@/lib/learning/server";

const ClaimSchema = z.object({
  userMissionId: z.number().int().positive(),
});

export async function POST(req: NextRequest) {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  const parsed = ClaimSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "ID misi tidak valid." }, { status: 400 });
  }

  const { data: udm } = await admin
    .from("user_daily_missions")
    .select("*, mission:mission_id(*)")
    .eq("id", parsed.data.userMissionId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!udm) {
    return NextResponse.json({ error: "Misi tidak ditemukan." }, { status: 404 });
  }
  if (!udm.is_completed) {
    return NextResponse.json(
      { error: "Target misi harian belum tercapai." },
      { status: 400 }
    );
  }
  if (udm.xp_claimed) {
    return NextResponse.json(
      { error: "Hadiah XP misi ini sudah diklaim." },
      { status: 409 }
    );
  }

  await admin
    .from("user_daily_missions")
    .update({ xp_claimed: true })
    .eq("id", udm.id);

  const gamification = await awardServerXpAndStreak({
    userId: user.id,
    activity: "mission_claim",
    reason: `Klaim misi harian: ${udm.mission?.title_id ?? "Misi"}`,
    referenceType: "daily_mission",
    referenceId: String(udm.id),
    idempotencyKey: `mission-claim-${udm.id}`,
  });

  return NextResponse.json({ ok: true, gamification });
}
