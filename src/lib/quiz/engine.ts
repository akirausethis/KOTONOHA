import type { JlptLevel } from "@/lib/types/japanese";

export type QuizQuestionType =
  | "multiple_choice"
  | "ja_to_id"
  | "id_to_ja"
  | "kanji_recognition"
  | "reading_selection"
  | "kana_identification"
  | "fill_in_blank"
  | "sentence_ordering"
  | "listening_recognition"
  | "stroke_count_selection";

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  prompt: string;
  promptSubtext?: string;
  japaneseTarget?: string;
  japaneseReading?: string;
  japaneseRomaji?: string;
  audioText?: string;
  options: string[];
  correctAnswer: string;
  explanationId: string;
  jlptLevel: JlptLevel;
  sourceProvenance: string;
  relatedItemType: "hiragana" | "katakana" | "kanji" | "vocabulary" | "grammar";
  relatedItemId: number;
}

export interface QuizSubmissionResult {
  questionId: string;
  isCorrect: boolean;
  userAnswer: string;
  correctAnswer: string;
  explanationId: string;
}

export function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const j = Math.abs(seed) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Pick distractors from real dictionary candidates, ensuring:
 * - No duplicates
 * - Never includes the correct answer
 * - Respects same category/level pool first
 */
export function pickDictionaryDistractors(
  correct: string,
  candidatePool: string[],
  count: number = 3,
  seed: string = "kotonoha"
): string[] {
  const normalizedCorrect = correct.trim().toLowerCase();
  const unique = Array.from(
    new Set(
      candidatePool
        .map((c) => c.trim())
        .filter((c) => c.length > 0 && c.toLowerCase() !== normalizedCorrect)
    )
  );
  return deterministicShuffle(unique, seed).slice(0, count);
}

export function buildMultipleChoiceOptions(
  correct: string,
  distractors: string[],
  seed: string
): string[] {
  const combined = Array.from(new Set([correct, ...distractors.slice(0, 3)]));
  return deterministicShuffle(combined, seed);
}

export function gradeQuizSession(
  questions: QuizQuestion[],
  answers: Record<string, string>
): {
  total: number;
  correct: number;
  scorePct: number;
  results: QuizSubmissionResult[];
} {
  const results: QuizSubmissionResult[] = questions.map((q) => {
    const userAnswer = (answers[q.id] ?? "").trim();
    const isCorrect =
      userAnswer.toLowerCase() === q.correctAnswer.trim().toLowerCase();
    return {
      questionId: q.id,
      isCorrect,
      userAnswer,
      correctAnswer: q.correctAnswer,
      explanationId: q.explanationId,
    };
  });

  const correct = results.filter((r) => r.isCorrect).length;
  const total = questions.length;
  const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;

  return { total, correct, scorePct, results };
}
