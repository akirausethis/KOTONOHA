-- 0003_gamification_schema.sql
-- XP, Progression Ranks, Timezone-Safe Streaks, Adaptive Daily Missions, Achievements, and Opt-In Leaderboards

CREATE TABLE IF NOT EXISTS user_xp (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  current_level INTEGER NOT NULL DEFAULT 1 CHECK (current_level BETWEEN 1 AND 10),
  weekly_xp INTEGER NOT NULL DEFAULT 0 CHECK (weekly_xp >= 0),
  monthly_xp INTEGER NOT NULL DEFAULT 0 CHECK (monthly_xp >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS xp_transactions (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0 AND amount <= 500),
  reason TEXT NOT NULL,
  reference_type TEXT,
  reference_id TEXT,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS user_streaks (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_active_local_date DATE,
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_activity_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL,
  xp_earned INTEGER NOT NULL DEFAULT 0,
  reviews_completed INTEGER NOT NULL DEFAULT 0,
  lessons_completed INTEGER NOT NULL DEFAULT 0,
  minutes_studied INTEGER NOT NULL DEFAULT 0,
  UNIQUE(user_id, activity_date)
);

CREATE TABLE IF NOT EXISTS daily_missions (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title_id TEXT NOT NULL,
  description_id TEXT NOT NULL,
  mission_type TEXT NOT NULL CHECK (mission_type IN ('review_vocab', 'learn_kanji', 'complete_grammar', 'practice_kana', 'complete_reading', 'quiz_accuracy')),
  target_count INTEGER NOT NULL CHECK (target_count > 0),
  min_jlpt_level TEXT NOT NULL DEFAULT 'N5',
  xp_reward INTEGER NOT NULL CHECK (xp_reward > 0)
);

CREATE TABLE IF NOT EXISTS user_daily_missions (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mission_id INTEGER NOT NULL REFERENCES daily_missions(id) ON DELETE CASCADE,
  mission_date DATE NOT NULL,
  current_progress INTEGER NOT NULL DEFAULT 0,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  xp_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, mission_id, mission_date)
);

CREATE TABLE IF NOT EXISTS achievements (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title_id TEXT NOT NULL,
  description_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('kana', 'vocabulary', 'kanji', 'streak', 'xp', 'jlpt', 'review')),
  criteria_type TEXT NOT NULL,
  criteria_threshold INTEGER NOT NULL,
  xp_reward INTEGER NOT NULL DEFAULT 50,
  badge_icon TEXT NOT NULL DEFAULT 'award'
);

CREATE TABLE IF NOT EXISTS user_achievements (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id INTEGER NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

-- Seed canonical daily missions
INSERT INTO daily_missions (code, title_id, description_id, mission_type, target_count, min_jlpt_level, xp_reward)
VALUES
  ('daily-practice-kana', 'Latihan Kana 10 Sesi', 'Selesaikan minimal 10 kartu atau soal Hiragana/Katakana hari ini.', 'practice_kana', 10, 'N5', 25),
  ('daily-review-vocab', 'Ulasan 20 Kosakata', 'Tinjau 20 kartu kosakata pada sesi Spaced Repetition.', 'review_vocab', 20, 'N5', 40),
  ('daily-learn-kanji', 'Pelajari 5 Kanji Baru', 'Pelajari atau tinjau 5 karakter Kanji sesuai level targetmu.', 'learn_kanji', 5, 'N5', 35),
  ('daily-grammar-lesson', '1 Pelajaran Tata Bahasa', 'Selesaikan 1 pelajaran atau kuis pola tata bahasa.', 'complete_grammar', 1, 'N5', 35),
  ('daily-reading-exercise', '1 Latihan Membaca', 'Selesaikan 1 teks bacaan dan jawab pertanyaan pemahamannya.', 'complete_reading', 1, 'N5', 40)
ON CONFLICT (code) DO NOTHING;

-- Seed canonical measurable achievements
INSERT INTO achievements (code, title_id, description_id, category, criteria_type, criteria_threshold, xp_reward, badge_icon)
VALUES
  ('first-hiragana-lesson', 'Langkah Pertama Hiragana', 'Selesaikan pelajaran Hiragana pertamamu.', 'kana', 'hiragana_lessons_completed', 1, 30, 'sparkles'),
  ('hiragana-complete', 'Penguasa Hiragana', 'Pelajari dan ulas seluruh 46 Hiragana dasar.', 'kana', 'hiragana_cards_mastered', 46, 100, 'check-circle'),
  ('katakana-complete', 'Penguasa Katakana', 'Pelajari dan ulas seluruh 46 Katakana dasar.', 'kana', 'katakana_cards_mastered', 46, 100, 'check-circle'),
  ('first-100-words', 'Kolektor 100 Kata', 'Mulai mempelajari dan meninjau 100 kosakata Jepang.', 'vocabulary', 'vocab_cards_seen', 100, 120, 'book-open'),
  ('first-50-kanji', 'Penjelajah 50 Kanji', 'Pelajari dan tinjau 50 karakter Kanji.', 'kanji', 'kanji_cards_seen', 50, 120, 'languages'),
  ('seven-day-streak', 'Konsisten 7 Hari', 'Pertahankan streak belajar selama 7 hari berturut-turut.', 'streak', 'streak_days', 7, 150, 'flame'),
  ('first-1000-xp', '1.000 XP Pertama', 'Kumpulkan total 1.000 XP dari aktivitas belajar.', 'xp', 'total_xp', 1000, 100, 'trophy'),
  ('review-master-100', 'Master Ulasan FSRS', 'Selesaikan 100 sesi ulasan kartu SRS.', 'review', 'total_reviews', 100, 100, 'repeat'),
  ('n5-path-complete', 'Fondasi N5 Tuntas', 'Selesaikan seluruh pelajaran pada jalur N5.', 'jlpt', 'n5_lessons_completed', 5, 250, 'graduation-cap')
ON CONFLICT (code) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_xp_transactions_user ON xp_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_daily_missions_user_date ON user_daily_missions(user_id, mission_date);
CREATE INDEX IF NOT EXISTS idx_user_xp_weekly ON user_xp(weekly_xp DESC);
