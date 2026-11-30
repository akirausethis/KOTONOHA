export type JlptLevel = "N5" | "N4" | "N3" | "N2" | "N1" | "Unclassified";

export type LearningItemType =
  | "hiragana"
  | "katakana"
  | "kanji"
  | "vocabulary"
  | "grammar";

export type SrsStatus =
  | "new"
  | "learning"
  | "review"
  | "relearning"
  | "suspended";

export type RecallRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface KanaCharacter {
  id: number;
  character: string;
  script: "hiragana" | "katakana";
  romaji: string;
  romaji_alt: string[];
  category:
    | "base"
    | "dakuten"
    | "handakuten"
    | "yoon"
    | "yoon_dakuten"
    | "yoon_handakuten"
    | "sokuon"
    | "other";
  base_character: string | null;
  stroke_count: number | null;
  unicode_hex: string;
  pronunciation_note_id: string | null;
  usage_notes_id: string | null;
  usage_notes_en: string | null;
  confusable_with: string[];
  sort_order: number;
}

export interface KanjiReading {
  reading_type: "on" | "kun";
  reading: string;
  reading_normalized: string;
  is_common: boolean;
}

export interface KanjiStrokePath {
  id: string;
  d: string;
  type: string;
}

export interface KanjiStrokeAsset {
  svg_viewbox: string;
  kanjivg_stroke_count: number;
  kanjidic_stroke_count: number | null;
  stroke_count_mismatch: boolean;
  strokes: KanjiStrokePath[];
  license: string;
  attribution: string;
}

export interface KanjiSummary {
  id: number;
  character: string;
  unicode_hex: string;
  stroke_count: number;
  grade: number | null;
  frequency_rank: number | null;
  is_joyo: boolean;
  is_jinmeiyo: boolean;
  jlpt_level: JlptLevel;
  jlpt_source: string | null;
  jlpt_confidence: string | null;
  meanings_en: string[];
  meanings_id: string[];
  meanings_id_status: "reviewed" | "community" | "draft" | "untranslated";
  radical_classical: number | null;
  radical_components: string[];
  kanji_readings?: Array<{
    reading_type: "on" | "kun";
    reading: string;
    reading_normalized: string;
  }>;
}

export interface KanjiDetail extends KanjiSummary {
  readings: KanjiReading[];
  nanori: string[];
  dic_refs: Record<string, string>;
  query_codes: Record<string, string>;
  stroke_asset: KanjiStrokeAsset | null;
}

export interface VocabularySense {
  sense_order: number;
  parts_of_speech: string[];
  glosses_en: string[];
  glosses_id: string[];
  glosses_id_status: "reviewed" | "community" | "draft" | "untranslated";
  translation_source: string | null;
  misc_tags: string[];
  field_tags: string[];
  dialect_tags: string[];
  info_notes: string[];
}

export interface VocabularySummary {
  id: number;
  jmdict_seq: string;
  primary_written: string;
  primary_reading: string;
  is_common: boolean;
  jlpt_level: JlptLevel;
  jlpt_source: string | null;
  jlpt_confidence: string | null;
  frequency_rank: number | null;
  pitch_accents: number[];
  furigana_segments: Array<{ ruby: string; rt?: string }>;
  senses: VocabularySense[];
}

export interface GrammarPoint {
  id: number;
  slug: string;
  pattern: string;
  jlpt_level: Exclude<JlptLevel, "Unclassified">;
  meaning_id: string;
  meaning_en: string | null;
  formation: string;
  formation_notes_id: string[];
  explanation_id: string;
  formality: string | null;
  common_mistakes_id: string[];
  similar_patterns: string[];
  examples: Array<{
    japanese: string;
    reading?: string;
    indonesian: string;
  }>;
  source_name: string;
  review_status: "reviewed" | "community_reviewed" | "draft";
}

export interface ReadingPassage {
  id: number;
  slug: string;
  title_ja: string;
  title_id: string;
  jlpt_level: Exclude<JlptLevel, "Unclassified">;
  body_segments: Array<{
    text: string;
    reading: string | null;
    meaning_id: string | null;
  }>;
  translation_id: string;
  comprehension_questions: Array<{
    question_id: string;
    options: string[];
    correct_index: number;
    explanation_id: string;
  }>;
  source_name: string;
  license: string;
  review_status: string;
}

export interface SrsCardRow {
  id: number;
  user_id: string;
  item_type: LearningItemType;
  item_id: number;
  status: SrsStatus;
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  last_review: string | null;
  is_bookmarked: boolean;
}
