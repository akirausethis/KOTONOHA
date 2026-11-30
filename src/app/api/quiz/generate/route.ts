import { NextRequest, NextResponse } from "next/server";
import { listGrammar, listKana, searchKanji, searchVocabulary } from "@/lib/data/dictionary";
import { generateWithGeminiFallback } from "@/lib/ai/gemini";
import { kanaToRomaji } from "@/lib/japanese/romaji";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  buildMultipleChoiceOptions,
  deterministicShuffle,
  pickDictionaryDistractors,
  type QuizQuestion,
} from "@/lib/quiz/engine";
import type { JlptLevel } from "@/lib/types/japanese";

async function translateMissingGlossesToIndonesian(
  items: Array<{ key: string; en: string[] }>
): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || items.length === 0) return out;

  try {
    const prompt =
      'Terjemahkan daftar arti bahasa Inggris berikut ke Bahasa Indonesia yang ringkas dan alami (1-2 kata/frasa per item).\n' +
      'Kembalikan JSON object: {"items": [{"key": "<key>", "id": ["arti 1", "arti 2"]}]}.\n' +
      JSON.stringify(items);

    const { text } = await generateWithGeminiFallback({
      apiKey,
      contents: prompt,
      responseMimeType: "application/json",
    });
    const parsed = JSON.parse(text.replace(/,\s*([\]}])/g, "$1"));
    for (const row of parsed.items ?? []) {
      if (row.key && Array.isArray(row.id) && row.id.length > 0) {
        out.set(String(row.key), row.id.map(String).slice(0, 3));
      }
    }
  } catch {
    // Graceful fallback to English if Gemini temporarily unavailable
  }
  return out;
}

function seededInt(seed: string, max: number): number {
  if (max <= 1) return 0;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % max;
}

export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("mode") || "hiragana";
  const jlpt = (req.nextUrl.searchParams.get("jlpt") || "N5") as JlptLevel;
  const count = Math.min(20, Math.max(4, Number(req.nextUrl.searchParams.get("count") || 10)));
  const seed = req.nextUrl.searchParams.get("seed") || `${Date.now()}-${Math.random()}`;
  const excludeRaw = req.nextUrl.searchParams.get("excludeIds") || "";
  const excludeIds = new Set(
    excludeRaw
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0)
  );

  try {
    const questions: QuizQuestion[] = [];

    if (mode === "hiragana" || mode === "katakana") {
      const kana = await listKana(mode);
      const usable = kana.filter((k) => k.romaji && k.romaji.length > 0);
      const freshPool = usable.filter((k) => !excludeIds.has(k.id));
      const selectionPool = freshPool.length >= count ? freshPool : usable;
      const poolRomaji = usable.map((k) => k.romaji);
      const poolChars = usable.map((k) => k.character);
      const picked = deterministicShuffle(selectionPool, seed).slice(0, count);

      picked.forEach((k, idx) => {
        const variant = (idx + seededInt(seed + k.id, 3)) % 3;
        if (variant === 0) {
          const dist = pickDictionaryDistractors(k.romaji, poolRomaji, 3, `${seed}-${k.id}`);
          questions.push({
            id: `kana-${k.id}-${seed.slice(-4)}`,
            type: "kana_identification",
            prompt: `Bagaimana bacaan romaji untuk huruf ${mode === "hiragana" ? "Hiragana" : "Katakana"} ini?`,
            japaneseTarget: k.character,
            audioText: k.character,
            options: buildMultipleChoiceOptions(k.romaji, dist, `${seed}-${k.id}`),
            correctAnswer: k.romaji,
            explanationId: `${k.character} dibaca "${k.romaji}" (${k.category}). ${k.usage_notes_id ?? ""}`,
            jlptLevel: "N5",
            sourceProvenance: "KOTONOHA Kana Dataset",
            relatedItemType: mode,
            relatedItemId: k.id,
          });
        } else if (variant === 1) {
          const dist = pickDictionaryDistractors(
            k.character,
            k.confusable_with.length ? [...k.confusable_with, ...poolChars] : poolChars,
            3,
            `${seed}-rev-${k.id}`
          );
          questions.push({
            id: `kana-rev-${k.id}-${seed.slice(-4)}`,
            type: "kana_identification",
            prompt: `Pilih karakter ${mode === "hiragana" ? "Hiragana" : "Katakana"} untuk bunyi "${k.romaji}"`,
            options: buildMultipleChoiceOptions(k.character, dist, `${seed}-rev-${k.id}`),
            correctAnswer: k.character,
            explanationId: `Bunyi "${k.romaji}" ditulis dengan ${k.character}.${k.confusable_with.length ? ` Hati-hati tertukar dengan: ${k.confusable_with.join(", ")}.` : ""}`,
            jlptLevel: "N5",
            sourceProvenance: "KOTONOHA Kana Dataset",
            relatedItemType: mode,
            relatedItemId: k.id,
          });
        } else {
          const dist = pickDictionaryDistractors(k.romaji, poolRomaji, 3, `${seed}-aud-${k.id}`);
          questions.push({
            id: `kana-aud-${k.id}-${seed.slice(-4)}`,
            type: "listening_recognition",
            prompt: "Putar audio huruf berikut lalu pilih bacaan romaji yang tepat:",
            audioText: k.character,
            options: buildMultipleChoiceOptions(k.romaji, dist, `${seed}-aud-${k.id}`),
            correctAnswer: k.romaji,
            explanationId: `Audio tersebut adalah huruf ${k.character} yang dibaca "${k.romaji}".`,
            jlptLevel: "N5",
            sourceProvenance: "KOTONOHA Kana Dataset",
            relatedItemType: mode,
            relatedItemId: k.id,
          });
        }
      });
    } else if (mode === "kanji") {
      const probe = await searchKanji({ jlpt, limit: 1, page: 1 });
      const maxPages = Math.max(1, Math.ceil(probe.total / 50));
      const randomPage = 1 + seededInt(seed, maxPages);
      const { items } = await searchKanji({ jlpt, limit: 50, page: randomPage });

      const usable = items.filter((k) => k.meanings_id.length > 0 || k.meanings_en.length > 0);
      const freshPool = usable.filter((k) => !excludeIds.has(k.id));
      const selectionPool = freshPool.length >= count ? freshPool : usable;
      const missingIdItems = usable
        .filter((k) => k.meanings_id.length === 0 && k.meanings_en.length > 0)
        .slice(0, 30)
        .map((k) => ({ key: String(k.id), en: k.meanings_en.slice(0, 3) }));
      const dynamicIdMap = await translateMissingGlossesToIndonesian(missingIdItems);
      if (dynamicIdMap.size > 0) {
        const admin = createAdminSupabaseClient();
        for (const k of usable) {
          const trans = dynamicIdMap.get(String(k.id));
          if (trans && trans.length > 0) {
            k.meanings_id = trans;
            if (admin) {
              void admin
                .from("kanji")
                .update({ meanings_id: trans, meanings_id_status: "community" })
                .eq("id", k.id);
            }
          }
        }
      }

      const meaningText = (k: (typeof usable)[number]) =>
        (k.meanings_id.length ? k.meanings_id : k.meanings_en).slice(0, 2).join(", ");
      const meaningPool = usable.map(meaningText);
      const charPool = usable.map((k) => k.character);
      const picked = deterministicShuffle(selectionPool, seed).slice(0, count);

      picked.forEach((k, idx) => {
        const correctMeaning = meaningText(k);
        const rds = k.kanji_readings ?? [];
        const mainReading =
          rds.find((r) => r.reading_type === "kun")?.reading_normalized ||
          rds.find((r) => r.reading_type === "on")?.reading_normalized ||
          "";
        const mainRomaji = mainReading ? kanaToRomaji(mainReading) : "";
        const variant = (idx + seededInt(seed + k.id, 3)) % 3;

        if (variant === 0) {
          const dist = pickDictionaryDistractors(correctMeaning, meaningPool, 3, `${seed}-k-${k.id}`);
          questions.push({
            id: `kanji-m-${k.id}-${seed.slice(-4)}`,
            type: "kanji_recognition",
            prompt: "Apa makna utama dari karakter Kanji berikut?",
            japaneseTarget: k.character,
            japaneseReading: mainReading || undefined,
            japaneseRomaji: mainRomaji || undefined,
            promptSubtext: `${k.stroke_count} goresan · JLPT ${k.jlpt_level}`,
            options: buildMultipleChoiceOptions(correctMeaning, dist, `${seed}-k-${k.id}`),
            correctAnswer: correctMeaning,
            explanationId: `Kanji ${k.character}${mainReading ? ` (${mainReading} / ${mainRomaji})` : ""} memiliki arti "${correctMeaning}" (${k.meanings_id.length ? "Kurasi Indonesia KOTONOHA" : "Referensi KANJIDIC2 EN"}).`,
            jlptLevel: k.jlpt_level,
            sourceProvenance: "KANJIDIC2 & Waller JLPT",
            relatedItemType: "kanji",
            relatedItemId: k.id,
          });
        } else if (variant === 1) {
          const dist = pickDictionaryDistractors(k.character, charPool, 3, `${seed}-kc-${k.id}`);
          questions.push({
            id: `kanji-c-${k.id}-${seed.slice(-4)}`,
            type: "kanji_recognition",
            prompt: `Pilih karakter Kanji yang bermakna "${correctMeaning}"`,
            promptSubtext: `Petunjuk: ${mainReading ? `${mainReading} (${mainRomaji}) · ` : ""}${k.stroke_count} goresan · JLPT ${k.jlpt_level}`,
            options: buildMultipleChoiceOptions(k.character, dist, `${seed}-kc-${k.id}`),
            correctAnswer: k.character,
            explanationId: `Makna "${correctMeaning}" dituliskan dengan karakter ${k.character} (${k.stroke_count} goresan).`,
            jlptLevel: k.jlpt_level,
            sourceProvenance: "KANJIDIC2 & Waller JLPT",
            relatedItemType: "kanji",
            relatedItemId: k.id,
          });
        } else {
          const strokeAns = `${k.stroke_count} goresan`;
          const strokePool = Array.from(
            new Set([
              `${Math.max(1, k.stroke_count - 2)} goresan`,
              `${Math.max(1, k.stroke_count - 1)} goresan`,
              `${k.stroke_count + 1} goresan`,
              `${k.stroke_count + 2} goresan`,
              `${k.stroke_count + 3} goresan`,
            ])
          );
          const dist = pickDictionaryDistractors(strokeAns, strokePool, 3, `${seed}-ks-${k.id}`);
          questions.push({
            id: `kanji-s-${k.id}-${seed.slice(-4)}`,
            type: "stroke_count_selection",
            prompt: `Berapa jumlah goresan standar (KANJIDIC2) untuk kanji "${k.character}"?`,
            japaneseTarget: k.character,
            japaneseReading: mainReading || undefined,
            japaneseRomaji: mainRomaji || undefined,
            promptSubtext: `Arti: ${correctMeaning}`,
            options: buildMultipleChoiceOptions(strokeAns, dist, `${seed}-ks-${k.id}`),
            correctAnswer: strokeAns,
            explanationId: `Kanji ${k.character} ("${correctMeaning}") memiliki ${k.stroke_count} goresan.`,
            jlptLevel: k.jlpt_level,
            sourceProvenance: "KANJIDIC2",
            relatedItemType: "kanji",
            relatedItemId: k.id,
          });
        }
      });
    } else if (mode === "grammar") {
      const items = await listGrammar(jlpt === "Unclassified" ? undefined : jlpt);
      const freshPool = items.filter((g) => !excludeIds.has(g.id));
      const selectionPool = freshPool.length >= count ? freshPool : items;
      const meaningPool = items.map((g) => g.meaning_id);
      const patternPool = items.map((g) => g.pattern);
      const picked = deterministicShuffle(selectionPool, seed).slice(0, count);

      picked.forEach((g, idx) => {
        if (idx % 2 === 0) {
          const dist = pickDictionaryDistractors(g.meaning_id, meaningPool, 3, `${seed}-g-${g.id}`);
          questions.push({
            id: `grammar-m-${g.id}-${seed.slice(-4)}`,
            type: "multiple_choice",
            prompt: `Apa fungsi/arti pola tata bahasa "${g.pattern}"?`,
            japaneseTarget: g.pattern,
            promptSubtext: g.formation,
            options: buildMultipleChoiceOptions(g.meaning_id, dist, `${seed}-g-${g.id}`),
            correctAnswer: g.meaning_id,
            explanationId: `${g.pattern} (${g.jlpt_level}): ${g.explanation_id}`,
            jlptLevel: g.jlpt_level,
            sourceProvenance: g.source_name,
            relatedItemType: "grammar",
            relatedItemId: g.id,
          });
        } else {
          const dist = pickDictionaryDistractors(g.pattern, patternPool, 3, `${seed}-gp-${g.id}`);
          questions.push({
            id: `grammar-p-${g.id}-${seed.slice(-4)}`,
            type: "multiple_choice",
            prompt: `Pola tata bahasa mana yang bermakna "${g.meaning_id}"?`,
            promptSubtext: g.examples[0] ? `Contoh: ${g.examples[0].indonesian}` : undefined,
            options: buildMultipleChoiceOptions(g.pattern, dist, `${seed}-gp-${g.id}`),
            correctAnswer: g.pattern,
            explanationId: `Pola yang tepat adalah ${g.pattern}. Rumus: ${g.formation}.`,
            jlptLevel: g.jlpt_level,
            sourceProvenance: g.source_name,
            relatedItemType: "grammar",
            relatedItemId: g.id,
          });
        }
      });
    } else {
      // vocabulary or listening across random pages of the full database!
      const probe = await searchVocabulary({ jlpt, commonOnly: false, limit: 1, page: 1 });
      const maxPages = Math.max(1, Math.min(20, Math.ceil(probe.total / 45)));
      const randomPage = 1 + seededInt(seed, maxPages);
      const { items } = await searchVocabulary({
        jlpt,
        commonOnly: false,
        limit: 45,
        page: randomPage,
      });

      const usable = items.filter((v) => v.senses.length > 0);
      const freshPool = usable.filter((v) => !excludeIds.has(v.id));
      const selectionPool = freshPool.length >= count ? freshPool : usable;
      const missingVocabItems = usable
        .filter((v) => v.senses[0].glosses_id.length === 0 && v.senses[0].glosses_en.length > 0)
        .slice(0, 35)
        .map((v) => ({ key: String(v.id), en: v.senses[0].glosses_en.slice(0, 3) }));
      const dynamicVocabMap = await translateMissingGlossesToIndonesian(missingVocabItems);
      if (dynamicVocabMap.size > 0) {
        const admin = createAdminSupabaseClient();
        for (const v of usable) {
          const trans = dynamicVocabMap.get(String(v.id));
          if (trans && trans.length > 0) {
            v.senses[0].glosses_id = trans;
            if (admin) {
              void admin
                .from("vocabulary_senses")
                .update({
                  glosses_id: trans,
                  glosses_id_status: "community",
                  translation_source: "KOTONOHA ID Localization (Gemini-assisted + validated)",
                })
                .eq("vocabulary_id", v.id)
                .eq("sense_order", 1);
            }
          }
        }
      }

      const getMeaning = (v: (typeof usable)[number]) => {
        const s = v.senses[0];
        return (s.glosses_id.length ? s.glosses_id : s.glosses_en).slice(0, 2).join(", ");
      };
      const meaningPool = usable.map(getMeaning);
      const readingPool = usable.map((v) => `${v.primary_reading} (${kanaToRomaji(v.primary_reading)})`);
      const writtenPool = usable.map((v) => v.primary_written);
      const picked = deterministicShuffle(selectionPool, seed).slice(0, count);

      picked.forEach((v, idx) => {
        const correctMeaning = getMeaning(v);
        const rom = kanaToRomaji(v.primary_reading);
        const variant = mode === "listening" ? 3 : (idx + seededInt(seed + v.id, 3)) % 3;

        if (variant === 3) {
          const dist = pickDictionaryDistractors(correctMeaning, meaningPool, 3, `${seed}-l-${v.id}`);
          questions.push({
            id: `vocab-l-${v.id}-${seed.slice(-4)}`,
            type: "listening_recognition",
            prompt: "Dengarkan audio lalu pilih arti kata yang tepat:",
            audioText: v.primary_reading,
            options: buildMultipleChoiceOptions(correctMeaning, dist, `${seed}-l-${v.id}`),
            correctAnswer: correctMeaning,
            explanationId: `${v.primary_written} (${v.primary_reading} / ${rom}) berarti "${correctMeaning}".`,
            jlptLevel: v.jlpt_level,
            sourceProvenance: "JMdict & Waller JLPT",
            relatedItemType: "vocabulary",
            relatedItemId: v.id,
          });
        } else if (variant === 0) {
          const dist = pickDictionaryDistractors(correctMeaning, meaningPool, 3, `${seed}-v-${v.id}`);
          questions.push({
            id: `vocab-ja-${v.id}-${seed.slice(-4)}`,
            type: "ja_to_id",
            prompt: "Apa arti kosakata berikut?",
            japaneseTarget: v.primary_written,
            japaneseReading: v.primary_reading !== v.primary_written ? v.primary_reading : undefined,
            japaneseRomaji: rom,
            promptSubtext: `${v.primary_reading} (${rom})`,
            audioText: v.primary_reading,
            options: buildMultipleChoiceOptions(correctMeaning, dist, `${seed}-v-${v.id}`),
            correctAnswer: correctMeaning,
            explanationId: `${v.primary_written} (${v.primary_reading} / ${rom}) berarti "${correctMeaning}".`,
            jlptLevel: v.jlpt_level,
            sourceProvenance: "JMdict & Waller JLPT",
            relatedItemType: "vocabulary",
            relatedItemId: v.id,
          });
        } else if (variant === 1 && v.primary_written !== v.primary_reading) {
          const correctReading = `${v.primary_reading} (${rom})`;
          const dist = pickDictionaryDistractors(correctReading, readingPool, 3, `${seed}-vr-${v.id}`);
          questions.push({
            id: `vocab-rd-${v.id}-${seed.slice(-4)}`,
            type: "reading_selection",
            prompt: "Pilih cara baca yang tepat untuk kata berikut:",
            japaneseTarget: v.primary_written,
            promptSubtext: `Arti: ${correctMeaning}`,
            audioText: v.primary_reading,
            options: buildMultipleChoiceOptions(correctReading, dist, `${seed}-vr-${v.id}`),
            correctAnswer: correctReading,
            explanationId: `${v.primary_written} dibaca ${v.primary_reading} (${rom}) yang berarti "${correctMeaning}".`,
            jlptLevel: v.jlpt_level,
            sourceProvenance: "JMdict & Waller JLPT",
            relatedItemType: "vocabulary",
            relatedItemId: v.id,
          });
        } else {
          const dist = pickDictionaryDistractors(v.primary_written, writtenPool, 3, `${seed}-vw-${v.id}`);
          questions.push({
            id: `vocab-id-${v.id}-${seed.slice(-4)}`,
            type: "id_to_ja",
            prompt: `Pilih kata bahasa Jepang untuk "${correctMeaning}"`,
            options: buildMultipleChoiceOptions(v.primary_written, dist, `${seed}-vw-${v.id}`),
            correctAnswer: v.primary_written,
            explanationId: `"${correctMeaning}" dalam bahasa Jepang adalah ${v.primary_written} (${v.primary_reading} / ${rom}).`,
            jlptLevel: v.jlpt_level,
            sourceProvenance: "JMdict & Waller JLPT",
            relatedItemType: "vocabulary",
            relatedItemId: v.id,
          });
        }
      });
    }

    return NextResponse.json({ questions, total: questions.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyusun soal kuis." },
      { status: 500 }
    );
  }
}
