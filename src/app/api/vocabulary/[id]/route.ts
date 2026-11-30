import { NextRequest, NextResponse } from "next/server";
import { getVocabularyDetail } from "@/lib/data/dictionary";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "ID kosakata tidak valid." }, { status: 400 });
  }
  try {
    const detail = await getVocabularyDetail(numId);
    if (!detail) {
      return NextResponse.json({ error: "Kosakata tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat detail kosakata." },
      { status: 500 }
    );
  }
}
