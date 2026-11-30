import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/learning/server";

const ReportSchema = z.object({
  targetType: z.enum(["kanji", "vocabulary", "grammar", "sentence", "ai_explanation"]),
  targetId: z.string().min(1).max(120),
  reason: z.string().min(3).max(200),
  details: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  const { user } = await getAuthenticatedUser();
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  const parsed = ReportSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Data laporan tidak valid." }, { status: 400 });
  }

  const { error } = await admin.from("user_content_reports").insert({
    user_id: user?.id ?? null,
    target_type: parsed.data.targetType,
    target_id: parsed.data.targetId,
    reason: parsed.data.reason,
    details: parsed.data.details ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
