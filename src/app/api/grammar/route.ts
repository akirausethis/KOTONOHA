import { NextRequest, NextResponse } from "next/server";
import { getGrammarBySlug, listGrammar } from "@/lib/data/dictionary";

export async function GET(req: NextRequest) {
  const jlpt = req.nextUrl.searchParams.get("jlpt") || undefined;
  const slug = req.nextUrl.searchParams.get("slug");
  try {
    if (slug) {
      const point = await getGrammarBySlug(slug);
      if (!point) {
        return NextResponse.json({ error: "Pola tata bahasa tidak ditemukan." }, { status: 404 });
      }
      return NextResponse.json({ item: point });
    }
    const items = await listGrammar(jlpt);
    return NextResponse.json({ items, total: items.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat tata bahasa." },
      { status: 500 }
    );
  }
}
