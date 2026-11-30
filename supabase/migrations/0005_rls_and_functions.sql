-- 0005_rls_and_functions.sql
-- Row Level Security Policies, Safe Leaderboard View, and Auth Profile Bootstrap

-- Enable RLS on all public dictionary tables (read-only for authenticated & anon)
ALTER TABLE language_data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE language_dataset_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE kana_characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE kanji_radicals ENABLE ROW LEVEL SECURITY;
ALTER TABLE kanji ENABLE ROW LEVEL SECURITY;
ALTER TABLE kanji_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE kanji_stroke_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_writings ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_senses ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_kanji ENABLE ROW LEVEL SECURITY;
ALTER TABLE jlpt_classifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE example_sentences ENABLE ROW LEVEL SECURITY;
ALTER TABLE sentence_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_sentences ENABLE ROW LEVEL SECURITY;
ALTER TABLE grammar_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE reading_passages ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;

-- Public read-only dictionary & curriculum policies
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'language_data_sources', 'language_dataset_versions', 'kana_characters',
    'kanji_radicals', 'kanji', 'kanji_readings', 'kanji_stroke_assets',
    'vocabulary', 'vocabulary_writings', 'vocabulary_readings',
    'vocabulary_senses', 'vocabulary_kanji', 'jlpt_classifications',
    'example_sentences', 'sentence_translations', 'vocabulary_sentences',
    'grammar_points', 'reading_passages', 'learning_paths', 'lessons',
    'lesson_items', 'daily_missions', 'achievements'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Public read %I" ON %I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Public read %I" ON %I FOR SELECT USING (true);', tbl, tbl);
  END LOOP;
END $$;

-- Enable RLS on all user-owned tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE srs_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE flashcard_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE flashcard_deck_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_xp ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_daily_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_content_reports ENABLE ROW LEVEL SECURITY;

-- Profiles: owner only
DROP POLICY IF EXISTS "Users select own profile" ON profiles;
CREATE POLICY "Users select own profile" ON profiles FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users insert own profile" ON profiles;
CREATE POLICY "Users insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users update own profile" ON profiles;
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Standard user_id ownership policies (SELECT for owner; mutations mostly via server service or validated owner checks)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'user_learning_progress', 'srs_cards', 'review_logs', 'flashcard_decks',
    'quiz_attempts', 'daily_activity_logs', 'user_daily_missions',
    'ai_sessions'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Owner all %I" ON %I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Owner all %I" ON %I FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);', tbl, tbl);
  END LOOP;
END $$;

-- Server-protected gamification tables: users can READ their own, but ONLY service_role (backend API) can mutate XP/achievements/streaks
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['user_xp', 'xp_transactions', 'user_streaks', 'user_achievements', 'ai_usage_logs']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Owner read %I" ON %I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Owner read %I" ON %I FOR SELECT USING (auth.uid() = user_id);', tbl, tbl);
  END LOOP;
END $$;

-- Flashcard deck items: owner via parent deck
DROP POLICY IF EXISTS "Owner deck items" ON flashcard_deck_items;
CREATE POLICY "Owner deck items" ON flashcard_deck_items FOR ALL
  USING (EXISTS (SELECT 1 FROM flashcard_decks d WHERE d.id = deck_id AND d.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM flashcard_decks d WHERE d.id = deck_id AND d.user_id = auth.uid()));

-- Content reports: authenticated users can insert and read their own reports
DROP POLICY IF EXISTS "Users insert reports" ON user_content_reports;
CREATE POLICY "Users insert reports" ON user_content_reports FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users read own reports" ON user_content_reports;
CREATE POLICY "Users read own reports" ON user_content_reports FOR SELECT USING (auth.uid() = user_id);

-- Privacy-respecting Opt-In Leaderboard View
CREATE OR REPLACE VIEW public_leaderboard AS
SELECT
  p.id AS user_id,
  p.display_name,
  p.current_jlpt_target,
  x.total_xp,
  x.weekly_xp,
  x.monthly_xp,
  x.current_level
FROM profiles p
JOIN user_xp x ON x.user_id = p.id
WHERE p.leaderboard_opt_in = TRUE;

-- Automatic user bootstrap trigger on auth.users creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', 'Pembelajar Kotonoha'))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_xp (user_id, total_xp, current_level, weekly_xp, monthly_xp)
  VALUES (NEW.id, 0, 1, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_streaks (user_id, current_streak, longest_streak, timezone)
  VALUES (NEW.id, 0, 0, 'Asia/Jakarta')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
