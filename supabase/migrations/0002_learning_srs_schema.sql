-- 0002_learning_srs_schema.sql
-- User Profiles, Learning Paths, Progress Tracking, Custom Decks, and FSRS-5 Spaced Repetition

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT 'Pembelajar Kotonoha',
  avatar_url TEXT,
  current_jlpt_target TEXT NOT NULL DEFAULT 'N5'
    CHECK (current_jlpt_target IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  initial_level_assessed TEXT NOT NULL DEFAULT 'Pemula'
    CHECK (initial_level_assessed IN ('Pemula', 'Kana', 'N5', 'N4', 'N3', 'N2', 'N1')),
  daily_goal_minutes INTEGER NOT NULL DEFAULT 15 CHECK (daily_goal_minutes BETWEEN 5 AND 180),
  daily_goal_xp INTEGER NOT NULL DEFAULT 50 CHECK (daily_goal_xp BETWEEN 10 AND 1000),
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  show_furigana BOOLEAN NOT NULL DEFAULT TRUE,
  show_romaji BOOLEAN NOT NULL DEFAULT TRUE,
  leaderboard_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learning_paths (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title_id TEXT NOT NULL,
  description_id TEXT NOT NULL,
  jlpt_level TEXT NOT NULL CHECK (jlpt_level IN ('Kana', 'N5', 'N4', 'N3', 'N2', 'N1')),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS lessons (
  id SERIAL PRIMARY KEY,
  path_id INTEGER NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  title_id TEXT NOT NULL,
  description_id TEXT NOT NULL,
  lesson_type TEXT NOT NULL CHECK (lesson_type IN ('kana', 'kanji', 'vocabulary', 'grammar', 'reading', 'listening', 'checkpoint')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  estimated_minutes INTEGER NOT NULL DEFAULT 10,
  xp_reward INTEGER NOT NULL DEFAULT 25
);

CREATE TABLE IF NOT EXISTS lesson_items (
  id SERIAL PRIMARY KEY,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('kana', 'kanji', 'vocabulary', 'grammar', 'reading')),
  item_id BIGINT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE(lesson_id, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS user_learning_progress (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'unlocked' CHECK (status IN ('locked', 'unlocked', 'in_progress', 'completed')),
  score_pct INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);

-- FSRS-5 Cards: Separate mastery state per (user_id, item_type, item_id)
-- A kanji card and vocabulary card sharing the same character remain independent.
CREATE TABLE IF NOT EXISTS srs_cards (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('hiragana', 'katakana', 'kanji', 'vocabulary', 'grammar')),
  item_id BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'learning', 'review', 'relearning', 'suspended')),
  due TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  stability DOUBLE PRECISION NOT NULL DEFAULT 0,
  difficulty DOUBLE PRECISION NOT NULL DEFAULT 0,
  elapsed_days INTEGER NOT NULL DEFAULT 0,
  scheduled_days INTEGER NOT NULL DEFAULT 0,
  learning_steps INTEGER NOT NULL DEFAULT 0,
  reps INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  last_review TIMESTAMPTZ,
  is_bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS review_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id BIGINT NOT NULL REFERENCES srs_cards(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL,
  item_id BIGINT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating IN (1, 2, 3, 4)), -- 1=Again, 2=Hard, 3=Good, 4=Easy
  state_before TEXT NOT NULL,
  state_after TEXT NOT NULL,
  stability_after DOUBLE PRECISION NOT NULL,
  difficulty_after DOUBLE PRECISION NOT NULL,
  scheduled_days INTEGER NOT NULL,
  elapsed_days INTEGER NOT NULL,
  response_ms INTEGER,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Custom Study Decks & Bookmarks
CREATE TABLE IF NOT EXISTS flashcard_decks (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS flashcard_deck_items (
  id BIGSERIAL PRIMARY KEY,
  deck_id BIGINT NOT NULL REFERENCES flashcard_decks(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('hiragana', 'katakana', 'kanji', 'vocabulary', 'grammar')),
  item_id BIGINT NOT NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(deck_id, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quiz_mode TEXT NOT NULL,
  jlpt_level TEXT,
  total_questions INTEGER NOT NULL,
  correct_answers INTEGER NOT NULL,
  score_pct INTEGER NOT NULL,
  duration_seconds INTEGER,
  breakdown_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_srs_due ON srs_cards(user_id, due) WHERE status <> 'suspended';
CREATE INDEX IF NOT EXISTS idx_srs_type_lapses ON srs_cards(user_id, item_type, lapses DESC);
CREATE INDEX IF NOT EXISTS idx_review_logs_user_date ON review_logs(user_id, reviewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_lesson_progress ON user_learning_progress(user_id, status);
