import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/learning/server";

export async function GET() {
  const { user } = await getAuthenticatedUser();
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  const { data: allAchievements } = await admin
    .from("achievements")
    .select("*")
    .order("id");

  let unlockedMap = new Map<number, string>();
  if (user) {
    const { data: userAch } = await admin
      .from("user_achievements")
      .select("achievement_id, unlocked_at")
      .eq("user_id", user.id);
    unlockedMap = new Map(
      (userAch ?? []).map((u) => [u.achievement_id, u.unlocked_at])
    );
  }

  const items = (allAchievements ?? []).map((a) => ({
    ...a,
    unlocked: unlockedMap.has(a.id),
    unlocked_at: unlockedMap.get(a.id) ?? null,
  }));

  return NextResponse.json({ items });
}
