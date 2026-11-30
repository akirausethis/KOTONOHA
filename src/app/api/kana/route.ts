import { NextRequest, NextResponse } from "next/server";
import { listKana } from "@/lib/data/dictionary";

export async function GET(req: NextRequest) {
  const scriptParam = req.nextUrl.searchParams.get("script");
  const script =
    scriptParam === "hiragana" || scriptParam === "katakana"
      ? scriptParam
      : undefined;

  try {
    const items = await listKana(script);
    return NextResponse.json({ items, total: items.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat data kana." },
      { status: 500 }
    );
  }
}
