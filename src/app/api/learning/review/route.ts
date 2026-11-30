import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser, submitFsrsCardReview } from "@/lib/learning/server";
import type { LearningItemType, RecallRating } from "@/lib/types/japanese";

const ReviewSchema = z.object({
  itemType: z.enum(["hiragana", "katakana", "kanji", "vocabulary", "grammar"]),
  itemId: z.number().int().positive(),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  responseMs: z.number().int().nonnegative().max(300000).optional(),
});

export async function POST(req: NextRequest) {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data ulasan tidak valid.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await submitFsrsCardReview({
      userId: user.id,
      itemType: parsed.data.itemType as LearningItemType,
      itemId: parsed.data.itemId,
      rating: parsed.data.rating as RecallRating,
      responseMs: parsed.data.responseMs,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan ulasan FSRS." },
      { status: 500 }
    );
  }
}
