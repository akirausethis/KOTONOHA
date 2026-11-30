import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { searchVocabulary } from "@/lib/data/dictionary";
import type { JlptLevel } from "@/lib/types/japanese";

const QuerySchema = z.object({
  jlpt: z.enum(["N5", "N4", "N3", "N2", "N1", "Unclassified"]).optional(),
  search: z.string().max(120).optional(),
  common: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

export async function GET(req: NextRequest) {
  const sp = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = QuerySchema.safeParse(sp);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parameter query kosakata tidak valid.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const res = await searchVocabulary({
      jlpt: parsed.data.jlpt as JlptLevel | undefined,
      search: parsed.data.search,
      commonOnly: parsed.data.common === "true",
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
      { error: err instanceof Error ? err.message : "Gagal memuat kamus kosakata." },
      { status: 500 }
    );
  }
}
