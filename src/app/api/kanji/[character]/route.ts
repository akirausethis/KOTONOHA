import { NextRequest, NextResponse } from "next/server";
import { getKanjiDetail } from "@/lib/data/dictionary";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ character: string }> }
) {
  const { character } = await context.params;
  try {
    const result = await getKanjiDetail(character);
    if (!result.kanji) {
      return NextResponse.json(
        { error: "Karakter kanji tidak ditemukan." },
        { status: 404 }
      );
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat detail kanji." },
      { status: 500 }
    );
  }
}
