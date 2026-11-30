import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type {
  GrammarPoint,
  JlptLevel,
  KanaCharacter,
  KanjiDetail,
  KanjiSummary,
  ReadingPassage,
  VocabularySummary,
} from "@/lib/types/japanese";

function getDb() {
  const client = createAdminSupabaseClient();
  if (!client) {
    throw new Error("Koneksi database Supabase belum dikonfigurasi.");
  }
  return client;
}

export async function getDictionaryCoverageStats() {
  const db = getDb();
  const [kanjiRes, vocabRes, kanaRes, grammarRes, sentRes, strokeRes] =
    await Promise.all([
      db.from("kanji").select("id", { count: "exact", head: true }),
      db.from("vocabulary").select("id", { count: "exact", head: true }),
      db.from("kana_characters").select("id", { count: "exact", head: true }),
      db.from("grammar_points").select("id", { count: "exact", head: true }),
      db.from("example_sentences").select("id", { count: "exact", head: true }),
      db.from("kanji_stroke_assets").select("id", { count: "exact", head: true }),
    ]);

  return {
    kanjiCount: kanjiRes.count ?? 0,
    vocabularyCount: vocabRes.count ?? 0,
    kanaCount: kanaRes.count ?? 0,
    grammarCount: grammarRes.count ?? 0,
    sentenceCount: sentRes.count ?? 0,
    strokeAssetCount: strokeRes.count ?? 0,
  };
}

export async function listKana(script?: "hiragana" | "katakana"): Promise<KanaCharacter[]> {
  const db = getDb();
  let query = db
    .from("kana_characters")
    .select("*")
    .order("sort_order", { ascending: true });
  if (script) {
    query = query.eq("script", script);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as KanaCharacter[];
}

export async function searchKanji(params: {
  jlpt?: JlptLevel;
  search?: string;
  joyoOnly?: boolean;
  grade?: number;
  page?: number;
  limit?: number;
}): Promise<{ items: KanjiSummary[]; total: number }> {
  const db = getDb();
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(60, Math.max(1, params.limit ?? 48));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = db
    .from("kanji")
    .select(
      "id, character, unicode_hex, stroke_count, grade, frequency_rank, is_joyo, is_jinmeiyo, jlpt_level, jlpt_source, jlpt_confidence, meanings_en, meanings_id, meanings_id_status, radical_classical, radical_components, kanji_readings(reading_type, reading, reading_normalized)",
      { count: "exact" }
    )
    .order("frequency_rank", { ascending: true, nullsFirst: false })
    .order("stroke_count", { ascending: true })
    .range(from, to);

  if (params.jlpt) {
    query = query.eq("jlpt_level", params.jlpt);
  }
  if (params.joyoOnly) {
    query = query.eq("is_joyo", true);
  }
  if (params.grade) {
    query = query.eq("grade", params.grade);
  }
  const q = params.search?.trim();
  if (q) {
    if (q.length === 1) {
      query = query.or(`character.eq.${q},meanings_en.cs.{${q}},meanings_id.cs.{${q}}`);
    } else {
      query = query.or(`meanings_en.cs.{${q.toLowerCase()}},meanings_id.cs.{${q.toLowerCase()}}`);
    }
  }

  const { data, count, error } = await query;
  if (error) throw error;
  return { items: (data ?? []) as KanjiSummary[], total: count ?? 0 };
}

export async function getKanjiDetail(character: string): Promise<{
  kanji: KanjiDetail | null;
  relatedVocabulary: VocabularySummary[];
}> {
  const db = getDb();
  const decoded = decodeURIComponent(character).trim();
  const { data: kRow, error } = await db
    .from("kanji")
    .select("*")
    .eq("character", decoded)
    .maybeSingle();

  if (error) throw error;
  if (!kRow) return { kanji: null, relatedVocabulary: [] };

  const [readingsRes, strokeRes, vocabLinksRes] = await Promise.all([
    db
      .from("kanji_readings")
      .select("reading_type, reading, reading_normalized, is_common")
      .eq("kanji_id", kRow.id),
    db
      .from("kanji_stroke_assets")
      .select("svg_viewbox, kanjivg_stroke_count, kanjidic_stroke_count, stroke_count_mismatch, strokes, license, attribution")
      .eq("kanji_id", kRow.id)
      .maybeSingle(),
    db
      .from("vocabulary_kanji")
      .select("vocabulary_id")
      .eq("kanji_id", kRow.id)
      .limit(30),
  ]);

  const vocabIds = Array.from(
    new Set((vocabLinksRes.data ?? []).map((v) => v.vocabulary_id))
  ).slice(0, 12);

  let relatedVocabulary: VocabularySummary[] = [];
  if (vocabIds.length > 0) {
    const { data: vData } = await db
      .from("vocabulary")
      .select(
        "id, jmdict_seq, primary_written, primary_reading, is_common, jlpt_level, jlpt_source, jlpt_confidence, frequency_rank, pitch_accents, furigana_segments, vocabulary_senses(sense_order, parts_of_speech, glosses_en, glosses_id, glosses_id_status, translation_source, misc_tags, field_tags, dialect_tags, info_notes)"
      )
      .in("id", vocabIds)
      .order("is_common", { ascending: false })
      .order("frequency_rank", { ascending: true, nullsFirst: false });

    relatedVocabulary = (vData ?? []).map((v) => ({
      ...v,
      senses: (v.vocabulary_senses ?? []).sort(
        (a: { sense_order: number }, b: { sense_order: number }) =>
          a.sense_order - b.sense_order
      ),
    })) as VocabularySummary[];
  }

  const detail: KanjiDetail = {
    ...(kRow as KanjiSummary),
    nanori: kRow.nanori ?? [],
    dic_refs: kRow.dic_refs ?? {},
    query_codes: kRow.query_codes ?? {},
    readings: (readingsRes.data ?? []) as KanjiDetail["readings"],
    stroke_asset: strokeRes.data
      ? (strokeRes.data as KanjiDetail["stroke_asset"])
      : null,
  };

  return { kanji: detail, relatedVocabulary };
}

export async function searchVocabulary(params: {
  jlpt?: JlptLevel;
  search?: string;
  commonOnly?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ items: VocabularySummary[]; total: number }> {
  const db = getDb();
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 30));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = db
    .from("vocabulary")
    .select(
      "id, jmdict_seq, primary_written, primary_reading, is_common, jlpt_level, jlpt_source, jlpt_confidence, frequency_rank, pitch_accents, furigana_segments, vocabulary_senses(sense_order, parts_of_speech, glosses_en, glosses_id, glosses_id_status, translation_source, misc_tags, field_tags, dialect_tags, info_notes)",
      { count: "exact" }
    )
    .order("is_common", { ascending: false })
    .order("frequency_rank", { ascending: true, nullsFirst: false })
    .range(from, to);

  if (params.jlpt) {
    query = query.eq("jlpt_level", params.jlpt);
  }
  if (params.commonOnly) {
    query = query.eq("is_common", true);
  }
  const q = params.search?.trim();
  if (q) {
    query = query.or(
      `primary_written.ilike.%${q}%,primary_reading.ilike.%${q}%`
    );
  }

  const { data, count, error } = await query;
  if (error) throw error;

  const items = (data ?? []).map((v) => ({
    ...v,
    senses: (v.vocabulary_senses ?? []).sort(
      (a: { sense_order: number }, b: { sense_order: number }) =>
        a.sense_order - b.sense_order
    ),
  })) as VocabularySummary[];

  return { items, total: count ?? 0 };
}

export async function getVocabularyDetail(id: number) {
  const db = getDb();
  const { data: vRow, error } = await db
    .from("vocabulary")
    .select(
      "*, vocabulary_writings(*), vocabulary_readings(*), vocabulary_senses(*)"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!vRow) return null;

  const [kanjiLinksRes, sentLinksRes] = await Promise.all([
    db
      .from("vocabulary_kanji")
      .select("position, kanji:kanji_id(id, character, stroke_count, jlpt_level, meanings_en, meanings_id)")
      .eq("vocabulary_id", id)
      .order("position", { ascending: true }),
    db
      .from("vocabulary_sentences")
      .select("sentence:sentence_id(id, source_record_id, japanese, license, sentence_translations(language_code, translation))")
      .eq("vocabulary_id", id)
      .limit(8),
  ]);

  return {
    ...vRow,
    senses: (vRow.vocabulary_senses ?? []).sort(
      (a: { sense_order: number }, b: { sense_order: number }) =>
        a.sense_order - b.sense_order
    ),
    kanji: (kanjiLinksRes.data ?? []).map((k) => k.kanji).filter(Boolean),
    examples: (sentLinksRes.data ?? []).map((s) => s.sentence).filter(Boolean),
  };
}

export async function listGrammar(jlpt?: string): Promise<GrammarPoint[]> {
  const db = getDb();
  let query = db
    .from("grammar_points")
    .select("*")
    .order("jlpt_level", { ascending: false })
    .order("id", { ascending: true });
  if (jlpt) {
    query = query.eq("jlpt_level", jlpt);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as GrammarPoint[];
}

export async function getGrammarBySlug(slug: string): Promise<GrammarPoint | null> {
  const db = getDb();
  const { data, error } = await db
    .from("grammar_points")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data as GrammarPoint | null;
}

export async function listReadingPassages(jlpt?: string): Promise<ReadingPassage[]> {
  const db = getDb();
  let query = db
    .from("reading_passages")
    .select("*")
    .order("id", { ascending: true });
  if (jlpt) {
    query = query.eq("jlpt_level", jlpt);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as ReadingPassage[];
}
