import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { searchKanji } from "@/lib/data/dictionary";
import type { JlptLevel } from "@/lib/types/japanese";

const QuerySchema = z.object({
  jlpt: z.enum(["N5", "N4", "N3", "N2", "N1", "Unclassified"]).optional(),
  search: z.string().max(100).optional(),
  joyo: z.enum(["true", "false"]).optional(),
  grade: z.coerce.number().int().min(1).max(10).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(48),
});

export async function GET(req: NextRequest) {
  const sp = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = QuerySchema.safeParse(sp);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parameter query kanji tidak valid.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const res = await searchKanji({
      jlpt: parsed.data.jlpt as JlptLevel | undefined,
      search: parsed.data.search,
      joyoOnly: parsed.data.joyo === "true",
      grade: parsed.data.grade,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });
    return NextResponse.json({
      ...res,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat pustaka kanji." },
      { status: 500 }
    );
  }
}
