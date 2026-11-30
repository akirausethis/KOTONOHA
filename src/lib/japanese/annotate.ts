import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export interface AnnotatedSegment {
  text: string;
  reading: string | null;
  meaning_id: string | null;
}

const HAS_KANJI_RE = /[\u4e00-\u9fff\u3400-\u4dbf]/;
const IS_KANA_OR_PUNCT_RE = /^[\u3040-\u30ff\u3000-\u303f、。！？\s]+$/;

export function extractCandidateTokens(sentences: string[]): {
  substrings: string[];
  kanjiChars: string[];
} {
  const subs = new Set<string>();
  const kanjis = new Set<string>();

  for (const s of sentences) {
    for (let i = 0; i < s.length; i++) {
      if (HAS_KANJI_RE.test(s[i])) {
        kanjis.add(s[i]);
      }
      for (let len = 1; len <= 6 && i + len <= s.length; len++) {
        const sub = s.slice(i, i + len);
        if (HAS_KANJI_RE.test(sub)) {
          subs.add(sub);
        }
      }
    }
  }

  return {
    substrings: Array.from(subs),
    kanjiChars: Array.from(kanjis),
  };
}

export function segmentJapaneseWithMaps(
  sentence: string,
  vocabMap: Map<string, { reading: string; meaning: string | null }>,
  kanjiMap: Map<string, { reading: string; meaning: string | null }>
): AnnotatedSegment[] {
  const rawSegments: AnnotatedSegment[] = [];
  let i = 0;

  while (i < sentence.length) {
    let matched = false;
    // Longest match up to 6 chars for substrings containing kanji
    for (let len = Math.min(6, sentence.length - i); len >= 1; len--) {
      const sub = sentence.slice(i, i + len);
      if (!HAS_KANJI_RE.test(sub)) continue;
      const v = vocabMap.get(sub);
      if (v) {
        rawSegments.push({
          text: sub,
          reading: v.reading !== sub ? v.reading : null,
          meaning_id: v.meaning,
        });
        i += len;
        matched = true;
        break;
      }
    }

    if (matched) continue;

    const ch = sentence[i];
    if (HAS_KANJI_RE.test(ch)) {
      const k = kanjiMap.get(ch);
      rawSegments.push({
        text: ch,
        reading: k?.reading ?? null,
        meaning_id: k?.meaning ?? null,
      });
      i += 1;
      continue;
    }

    // Group contiguous kana / punctuation runs so kanaToRomaji reads words naturally
    let j = i + 1;
    while (
      j < sentence.length &&
      !HAS_KANJI_RE.test(sentence[j]) &&
      !/[。、！？\s]/.test(sentence[j]) &&
      !/[。、！？\s]/.test(ch)
    ) {
      j++;
    }
    const run = sentence.slice(i, j);
    rawSegments.push({
      text: run,
      reading: null,
      meaning_id: null,
    });
    i = j;
  }

  return rawSegments;
}

export async function annotateSentencesFromDb(
  sentences: string[]
): Promise<AnnotatedSegment[][]> {
  const admin = createAdminSupabaseClient();
  if (!admin || sentences.length === 0) {
    return sentences.map((s) => [{ text: s, reading: null, meaning_id: null }]);
  }

  const { substrings, kanjiChars } = extractCandidateTokens(sentences);

  const vocabMap = new Map<string, { reading: string; meaning: string | null }>();
  const kanjiMap = new Map<string, { reading: string; meaning: string | null }>();

  // Batch lookup in real JMdict vocabulary table
  if (substrings.length > 0) {
    // Query in chunks of 150 to keep URL safe
    for (let idx = 0; idx < substrings.length; idx += 150) {
      const chunk = substrings.slice(idx, idx + 150);
      const { data } = await admin
        .from("vocabulary")
        .select(
          "primary_written, primary_reading, is_common, frequency_rank, vocabulary_senses(sense_order, glosses_id, glosses_en)"
        )
        .in("primary_written", chunk)
        .order("is_common", { ascending: false })
        .order("frequency_rank", { ascending: true, nullsFirst: false });

      for (const row of data ?? []) {
        if (vocabMap.has(row.primary_written)) continue;
        const senses = (row.vocabulary_senses ?? []) as Array<{
          sense_order: number;
          glosses_id: string[];
          glosses_en: string[];
        }>;
        const first = senses.sort((a, b) => a.sense_order - b.sense_order)[0];
        const meaning = first
          ? (first.glosses_id?.length ? first.glosses_id : first.glosses_en)
              .slice(0, 2)
              .join(", ")
          : null;
        vocabMap.set(row.primary_written, {
          reading: row.primary_reading,
          meaning,
        });
      }
    }
  }

  // Fallback per-kanji reading from KANJIDIC2 for inflected stems (e.g. 止め -> 止)
  if (kanjiChars.length > 0) {
    const { data: kData } = await admin
      .from("kanji")
      .select(
        "character, meanings_id, meanings_en, kanji_readings(reading_type, reading_normalized)"
      )
      .in("character", kanjiChars);

    for (const row of kData ?? []) {
      const rds = (row.kanji_readings ?? []) as Array<{
        reading_type: "on" | "kun";
        reading_normalized: string;
      }>;
      // Prefer kunyomi for standalone stems, else onyomi
      const kun = rds.find((r) => r.reading_type === "kun")?.reading_normalized;
      const on = rds.find((r) => r.reading_type === "on")?.reading_normalized;
      const chosen = kun || on;
      if (chosen) {
        const meaning = (
          row.meanings_id?.length ? row.meanings_id : row.meanings_en
        )
          .slice(0, 2)
          .join(", ");
        kanjiMap.set(row.character, { reading: chosen, meaning });
      }
    }
  }

  return sentences.map((s) =>
    IS_KANA_OR_PUNCT_RE.test(s)
      ? [{ text: s, reading: null, meaning_id: null }]
      : segmentJapaneseWithMaps(s, vocabMap, kanjiMap)
  );
}
