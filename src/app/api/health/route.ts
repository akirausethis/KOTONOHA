import { NextResponse } from "next/server";
import { getDictionaryCoverageStats } from "@/lib/data/dictionary";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function GET() {
  const { isConfigured } = getSupabasePublicConfig();
  if (!isConfigured) {
    return NextResponse.json(
      { ok: false, configured: false, message: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }
  try {
    const stats = await getDictionaryCoverageStats();
    return NextResponse.json({ ok: true, configured: true, stats });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: err instanceof Error ? err.message : "Database error",
      },
      { status: 500 }
    );
  }
}
