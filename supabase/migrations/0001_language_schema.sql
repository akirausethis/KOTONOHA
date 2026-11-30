-- 0001_language_schema.sql
-- KOTONOHA Core Japanese Language Dictionary, Provenance, and Curriculum Schema

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Provenance & Dataset Versioning
CREATE TABLE IF NOT EXISTS language_data_sources (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  copyright_holder TEXT NOT NULL,
  license_name TEXT NOT NULL,
  license_url TEXT,
  project_url TEXT,
  attribution_text TEXT NOT NULL,
  update_policy TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS language_dataset_versions (
  id SERIAL PRIMARY KEY,
  source_id INTEGER NOT NULL REFERENCES language_data_sources(id) ON DELETE CASCADE,
  version_tag TEXT NOT NULL,
  source_url TEXT,
  sha256 TEXT,
  records_discovered INTEGER NOT NULL DEFAULT 0,
  records_imported INTEGER NOT NULL DEFAULT 0,
  records_updated INTEGER NOT NULL DEFAULT 0,
  records_rejected INTEGER NOT NULL DEFAULT 0,
  duplicate_records INTEGER NOT NULL DEFAULT 0,
  missing_fields_count INTEGER NOT NULL DEFAULT 0,
  summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(source_id, version_tag)
);

-- 2. Kana (Hiragana & Katakana)
CREATE TABLE IF NOT EXISTS kana_characters (
  id SERIAL PRIMARY KEY,
  character TEXT UNIQUE NOT NULL,
  script TEXT NOT NULL CHECK (script IN ('hiragana', 'katakana')),
  romaji TEXT NOT NULL,
  romaji_alt TEXT[] NOT NULL DEFAULT '{}',
  category TEXT NOT NULL CHECK (category IN (
    'base', 'dakuten', 'handakuten', 'yoon', 'yoon_dakuten', 'yoon_handakuten', 'sokuon', 'other'
  )),
  base_character TEXT,
  stroke_count INTEGER,
  unicode_hex TEXT NOT NULL,
  pronunciation_note_id TEXT,
  usage_notes_id TEXT,
  usage_notes_en TEXT,
  confusable_with TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  source_id INTEGER REFERENCES language_data_sources(id)
);

-- 3. Radicals (KRADFILE / RADKFILE + Kangxi)
CREATE TABLE IF NOT EXISTS kanji_radicals (
  id SERIAL PRIMARY KEY,
  character TEXT UNIQUE NOT NULL,
  classical_number INTEGER,
  stroke_count INTEGER NOT NULL,
  meanings_en TEXT[] NOT NULL DEFAULT '{}',
  meanings_id TEXT[] NOT NULL DEFAULT '{}',
  variant_forms TEXT[] NOT NULL DEFAULT '{}',
  source_id INTEGER REFERENCES language_data_sources(id)
);

-- 4. Kanji (KANJIDIC2)
CREATE TABLE IF NOT EXISTS kanji (
  id SERIAL PRIMARY KEY,
  character TEXT UNIQUE NOT NULL,
  unicode_hex TEXT NOT NULL,
  jis208 TEXT,
  stroke_count INTEGER NOT NULL,
  stroke_count_variants INTEGER[] NOT NULL DEFAULT '{}',
  grade INTEGER,
  frequency_rank INTEGER,
  is_joyo BOOLEAN NOT NULL DEFAULT FALSE,
  is_jinmeiyo BOOLEAN NOT NULL DEFAULT FALSE,
  jlpt_level TEXT NOT NULL DEFAULT 'Unclassified'
    CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1', 'Unclassified')),
  jlpt_old INTEGER,
  jlpt_source TEXT,
  jlpt_confidence TEXT,
  meanings_en TEXT[] NOT NULL DEFAULT '{}',
  meanings_id TEXT[] NOT NULL DEFAULT '{}',
  meanings_id_status TEXT NOT NULL DEFAULT 'untranslated'
    CHECK (meanings_id_status IN ('reviewed', 'community', 'draft', 'untranslated')),
  radical_classical INTEGER,
  radical_components TEXT[] NOT NULL DEFAULT '{}',
  nanori TEXT[] NOT NULL DEFAULT '{}',
  dic_refs JSONB NOT NULL DEFAULT '{}'::jsonb,
  query_codes JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_id INTEGER REFERENCES language_data_sources(id),
  source_version TEXT
);

CREATE TABLE IF NOT EXISTS kanji_readings (
  id BIGSERIAL PRIMARY KEY,
  kanji_id INTEGER NOT NULL REFERENCES kanji(id) ON DELETE CASCADE,
  reading_type TEXT NOT NULL CHECK (reading_type IN ('on', 'kun')),
  reading TEXT NOT NULL,
  reading_normalized TEXT NOT NULL,
  is_common BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(kanji_id, reading_type, reading)
);

CREATE TABLE IF NOT EXISTS kanji_stroke_assets (
  id SERIAL PRIMARY KEY,
  kanji_id INTEGER UNIQUE NOT NULL REFERENCES kanji(id) ON DELETE CASCADE,
  character TEXT NOT NULL,
  svg_viewbox TEXT NOT NULL DEFAULT '0 0 109 109',
  kanjivg_stroke_count INTEGER NOT NULL,
  kanjidic_stroke_count INTEGER,
  stroke_count_mismatch BOOLEAN NOT NULL DEFAULT FALSE,
  strokes JSONB NOT NULL,
  svg_raw TEXT,
  license TEXT NOT NULL,
  attribution TEXT NOT NULL,
  source_id INTEGER REFERENCES language_data_sources(id)
);

-- 5. Vocabulary (JMdict + Kanjium + JmdictFurigana)
CREATE TABLE IF NOT EXISTS vocabulary (
  id BIGSERIAL PRIMARY KEY,
  jmdict_seq TEXT UNIQUE NOT NULL,
  primary_written TEXT NOT NULL,
  primary_reading TEXT NOT NULL,
  romaji TEXT,
  is_common BOOLEAN NOT NULL DEFAULT FALSE,
  jlpt_level TEXT NOT NULL DEFAULT 'Unclassified'
    CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1', 'Unclassified')),
  jlpt_source TEXT,
  jlpt_confidence TEXT,
  frequency_rank INTEGER,
  pitch_accents JSONB NOT NULL DEFAULT '[]'::jsonb,
  furigana_segments JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_id INTEGER REFERENCES language_data_sources(id),
  source_version TEXT
);

CREATE TABLE IF NOT EXISTS vocabulary_writings (
  id BIGSERIAL PRIMARY KEY,
  vocabulary_id BIGINT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  is_common BOOLEAN NOT NULL DEFAULT FALSE,
  tags TEXT[] NOT NULL DEFAULT '{}',
  UNIQUE(vocabulary_id, text)
);

CREATE TABLE IF NOT EXISTS vocabulary_readings (
  id BIGSERIAL PRIMARY KEY,
  vocabulary_id BIGINT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  kana TEXT NOT NULL,
  is_common BOOLEAN NOT NULL DEFAULT FALSE,
  applies_to_kanji TEXT[] NOT NULL DEFAULT '{"*"}',
  tags TEXT[] NOT NULL DEFAULT '{}',
  pitch_positions INTEGER[] NOT NULL DEFAULT '{}',
  UNIQUE(vocabulary_id, kana)
);

CREATE TABLE IF NOT EXISTS vocabulary_senses (
  id BIGSERIAL PRIMARY KEY,
  vocabulary_id BIGINT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  sense_order INTEGER NOT NULL,
  parts_of_speech TEXT[] NOT NULL DEFAULT '{}',
  glosses_en TEXT[] NOT NULL DEFAULT '{}',
  glosses_id TEXT[] NOT NULL DEFAULT '{}',
  glosses_id_status TEXT NOT NULL DEFAULT 'untranslated'
    CHECK (glosses_id_status IN ('reviewed', 'community', 'draft', 'untranslated')),
  translation_source TEXT,
  misc_tags TEXT[] NOT NULL DEFAULT '{}',
  field_tags TEXT[] NOT NULL DEFAULT '{}',
  dialect_tags TEXT[] NOT NULL DEFAULT '{}',
  info_notes TEXT[] NOT NULL DEFAULT '{}',
  related_terms JSONB NOT NULL DEFAULT '[]'::jsonb,
  antonyms JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE(vocabulary_id, sense_order)
);

CREATE TABLE IF NOT EXISTS vocabulary_kanji (
  vocabulary_id BIGINT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  kanji_id INTEGER NOT NULL REFERENCES kanji(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  PRIMARY KEY(vocabulary_id, kanji_id, position)
);

-- 6. Transparent JLPT Classification Provenance & Conflict Tracking
CREATE TABLE IF NOT EXISTS jlpt_classifications (
  id BIGSERIAL PRIMARY KEY,
  item_type TEXT NOT NULL CHECK (item_type IN ('kanji', 'vocabulary', 'grammar')),
  item_key TEXT NOT NULL,
  reading TEXT NOT NULL DEFAULT '',
  jmdict_seq TEXT,
  jlpt_level TEXT NOT NULL CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1', 'Unclassified')),
  classification_source TEXT NOT NULL,
  classification_confidence TEXT NOT NULL,
  classification_version TEXT NOT NULL,
  conflict_levels TEXT[] NOT NULL DEFAULT '{}',
  resolution_policy TEXT,
  review_status TEXT NOT NULL DEFAULT 'community_reference',
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(item_type, item_key, reading, classification_source)
);

-- 7. Example Sentences & Translations (Tatoeba)
CREATE TABLE IF NOT EXISTS example_sentences (
  id BIGSERIAL PRIMARY KEY,
  source_record_id TEXT NOT NULL,
  japanese TEXT NOT NULL,
  furigana_segments JSONB NOT NULL DEFAULT '[]'::jsonb,
  jlpt_level TEXT NOT NULL DEFAULT 'Unclassified'
    CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1', 'Unclassified')),
  source_id INTEGER NOT NULL REFERENCES language_data_sources(id),
  license TEXT NOT NULL,
  UNIQUE(source_id, source_record_id)
);

CREATE TABLE IF NOT EXISTS sentence_translations (
  id BIGSERIAL PRIMARY KEY,
  sentence_id BIGINT NOT NULL REFERENCES example_sentences(id) ON DELETE CASCADE,
  language_code TEXT NOT NULL,
  translation TEXT NOT NULL,
  source_record_id TEXT,
  source_id INTEGER REFERENCES language_data_sources(id),
  review_status TEXT NOT NULL DEFAULT 'upstream_verified',
  UNIQUE(sentence_id, language_code, translation)
);

CREATE TABLE IF NOT EXISTS vocabulary_sentences (
  vocabulary_id BIGINT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  sentence_id BIGINT NOT NULL REFERENCES example_sentences(id) ON DELETE CASCADE,
  PRIMARY KEY(vocabulary_id, sentence_id)
);

-- 8. Curated Grammar & Reading Passages
CREATE TABLE IF NOT EXISTS grammar_points (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  pattern TEXT NOT NULL,
  jlpt_level TEXT NOT NULL CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  meaning_id TEXT NOT NULL,
  meaning_en TEXT,
  formation TEXT NOT NULL,
  formation_notes_id TEXT[] NOT NULL DEFAULT '{}',
  explanation_id TEXT NOT NULL,
  formality TEXT,
  common_mistakes_id TEXT[] NOT NULL DEFAULT '{}',
  similar_patterns TEXT[] NOT NULL DEFAULT '{}',
  examples JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_name TEXT NOT NULL,
  review_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (review_status IN ('reviewed', 'community_reviewed', 'draft')),
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reading_passages (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title_ja TEXT NOT NULL,
  title_id TEXT NOT NULL,
  jlpt_level TEXT NOT NULL CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  body_segments JSONB NOT NULL,
  translation_id TEXT NOT NULL,
  comprehension_questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_name TEXT NOT NULL,
  license TEXT NOT NULL,
  review_status TEXT NOT NULL DEFAULT 'reviewed'
);

-- 9. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_kana_script ON kana_characters(script, sort_order);

CREATE INDEX IF NOT EXISTS idx_kanji_jlpt ON kanji(jlpt_level);
CREATE INDEX IF NOT EXISTS idx_kanji_grade ON kanji(grade);
CREATE INDEX IF NOT EXISTS idx_kanji_freq ON kanji(frequency_rank) WHERE frequency_rank IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_kanji_joyo ON kanji(is_joyo) WHERE is_joyo = TRUE;
CREATE INDEX IF NOT EXISTS idx_kanji_meanings_en_gin ON kanji USING GIN (meanings_en);
CREATE INDEX IF NOT EXISTS idx_kanji_meanings_id_gin ON kanji USING GIN (meanings_id);
CREATE INDEX IF NOT EXISTS idx_kanji_readings_norm ON kanji_readings(reading_normalized);

CREATE INDEX IF NOT EXISTS idx_vocab_jlpt ON vocabulary(jlpt_level);
CREATE INDEX IF NOT EXISTS idx_vocab_common ON vocabulary(is_common) WHERE is_common = TRUE;
CREATE INDEX IF NOT EXISTS idx_vocab_freq ON vocabulary(frequency_rank) WHERE frequency_rank IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_vocab_written_trgm ON vocabulary USING GIN (primary_written gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_vocab_reading_trgm ON vocabulary USING GIN (primary_reading gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_vocab_writings_text ON vocabulary_writings(text);
CREATE INDEX IF NOT EXISTS idx_vocab_readings_kana ON vocabulary_readings(kana);
CREATE INDEX IF NOT EXISTS idx_vocab_senses_en_gin ON vocabulary_senses USING GIN (glosses_en);
CREATE INDEX IF NOT EXISTS idx_vocab_senses_id_gin ON vocabulary_senses USING GIN (glosses_id);
CREATE INDEX IF NOT EXISTS idx_vocab_kanji_kanji_id ON vocabulary_kanji(kanji_id);

CREATE INDEX IF NOT EXISTS idx_jlpt_class_lookup ON jlpt_classifications(item_type, jlpt_level, item_key);
CREATE INDEX IF NOT EXISTS idx_sentence_trans_lang ON sentence_translations(sentence_id, language_code);
CREATE INDEX IF NOT EXISTS idx_grammar_jlpt ON grammar_points(jlpt_level);
