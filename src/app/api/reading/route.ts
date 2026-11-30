import { NextRequest, NextResponse } from "next/server";
import { listReadingPassages } from "@/lib/data/dictionary";
import { annotateSentencesFromDb } from "@/lib/japanese/annotate";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { deterministicShuffle } from "@/lib/quiz/engine";
import type { ReadingPassage } from "@/lib/types/japanese";

export async function GET(req: NextRequest) {
  const jlpt = req.nextUrl.searchParams.get("jlpt") || undefined;
  const seed = req.nextUrl.searchParams.get("seed") || `${Date.now()}-${Math.random()}`;

  try {
    const curated = await listReadingPassages(jlpt);

    const dynamicPassages: ReadingPassage[] = [];
    const admin = createAdminSupabaseClient();
    if (admin) {
      const { count } = await admin
        .from("sentence_translations")
        .select("id", { count: "exact", head: true })
        .eq("language_code", "id");

      const totalId = count ?? 0;
      if (totalId >= 20) {
        const maxOffset = Math.max(0, totalId - 24);
        let h = 2166136261;
        for (let i = 0; i < seed.length; i++) {
          h ^= seed.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        const offset = Math.abs(h) % Math.max(1, maxOffset);

        const { data: pairs } = await admin
          .from("sentence_translations")
          .select("translation, example_sentences(id, source_record_id, japanese)")
          .eq("language_code", "id")
          .range(offset, offset + 23);

        const validPairs = (pairs ?? [])
          .map((p) => {
            const s = Array.isArray(p.example_sentences)
              ? p.example_sentences[0]
              : p.example_sentences;
            return s && s.japanese && p.translation
              ? {
                  id: s.id as number,
                  japanese: s.japanese as string,
                  indonesian: p.translation as string,
                  recordId: s.source_record_id as string,
                }
              : null;
          })
          .filter(Boolean) as Array<{
          id: number;
          japanese: string;
          indonesian: string;
          recordId: string;
        }>;

        const shuffled = deterministicShuffle(validPairs, seed);
        if (shuffled.length >= 6) {
          const picked = shuffled.slice(0, 3);
          const distractorsPool = shuffled.slice(3).map((x) => x.indonesian);
          const annotatedList = await annotateSentencesFromDb(
            picked.map((p) => p.japanese)
          );

          dynamicPassages.push({
            id: 900000 + (Math.abs(h) % 90000),
            slug: `tatoeba-dynamic-${Math.abs(h).toString(36)}`,
            title_ja: "今日の日本語読解",
            title_id: `Latihan Baca Acak (#${(Math.abs(h) % 999) + 1})`,
            jlpt_level: (jlpt as ReadingPassage["jlpt_level"]) || "N4",
            body_segments: picked.flatMap((p, idx) => [
              ...annotatedList[idx].map((seg) => ({
                ...seg,
                meaning_id: seg.meaning_id || p.indonesian,
              })),
              ...(idx < picked.length - 1
                ? [{ text: " ", reading: null, meaning_id: null }]
                : []),
            ]),
            translation_id: picked.map((p, i) => `${i + 1}. ${p.indonesian}`).join(" "),
            comprehension_questions: picked.map((p, qIdx) => {
              const dist = distractorsPool.slice(0, 3);
              const opts = deterministicShuffle([p.indonesian, ...dist], `${seed}-q-${qIdx}`);
              return {
                question_id: `Apa arti kalimat: 「${p.japanese}」?`,
                options: opts,
                correct_index: opts.indexOf(p.indonesian),
                explanation_id: `Kalimat 「${p.japanese}」 berarti "${p.indonesian}" (Sumber: ${p.recordId}).`,
              };
            }),
            source_name: "Tatoeba jpn–ind (Acak Harian)",
            license: "CC BY 2.0 FR",
            review_status: "upstream_verified",
          });
        }
      }
    }

    // Put freshly generated random Tatoeba passage first so every refresh gives a new reading!
    const combined = [...dynamicPassages, ...deterministicShuffle(curated, seed)];
    return NextResponse.json({ items: combined, total: combined.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat latihan membaca." },
      { status: 500 }
    );
  }
}
