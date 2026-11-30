import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getDictionaryCoverageStats } from "@/lib/data/dictionary";

export async function GET() {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }
  try {
    const [{ data: sources }, { data: versions }, counts] = await Promise.all([
      admin.from("language_data_sources").select("*").order("id"),
      admin
        .from("language_dataset_versions")
        .select("*")
        .order("imported_at", { ascending: false }),
      getDictionaryCoverageStats(),
    ]);
    return NextResponse.json({
      sources: sources ?? [],
      versions: versions ?? [],
      counts,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat data sumber." },
      { status: 500 }
    );
  }
}
