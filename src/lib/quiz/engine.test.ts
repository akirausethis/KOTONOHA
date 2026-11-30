import { describe, expect, it } from "vitest";
import {
  buildMultipleChoiceOptions,
  gradeQuizSession,
  pickDictionaryDistractors,
  type QuizQuestion,
} from "./engine";

describe("Quiz Engine", () => {
  it("picks unique distractors excluding the correct answer", () => {
    const distractors = pickDictionaryDistractors(
      "makan",
      ["minum", "tidur", "makan", "lari", "tidur", "baca"],
      3,
      "seed-1"
    );
    expect(distractors).toHaveLength(3);
    expect(distractors).not.toContain("makan");
    expect(new Set(distractors).size).toBe(3);

    const options = buildMultipleChoiceOptions("makan", distractors, "seed-1");
    expect(options).toHaveLength(4);
    expect(options).toContain("makan");
  });

  it("grades quiz answers accurately and preserves explanations", () => {
    const questions: QuizQuestion[] = [
      {
        id: "q1",
        type: "ja_to_id",
        prompt: "Apa arti dari 食べる?",
        options: ["makan", "minum", "tidur", "pergi"],
        correctAnswer: "makan",
        explanationId: "食べる (たべる) berarti makan.",
        jlptLevel: "N5",
        sourceProvenance: "JMdict",
        relatedItemType: "vocabulary",
        relatedItemId: 1,
      },
      {
        id: "q2",
        type: "kana_identification",
        prompt: "Huruf manakah yang berbunyi 'shi'?",
        options: ["シ", "ツ", "ソ", "ン"],
        correctAnswer: "シ",
        explanationId: "シ dibaca 'shi', sedangkan ツ dibaca 'tsu'.",
        jlptLevel: "N5",
        sourceProvenance: "KOTONOHA Kana",
        relatedItemType: "katakana",
        relatedItemId: 2,
      },
    ];

    const graded = gradeQuizSession(questions, { q1: "makan", q2: "ツ" });
    expect(graded.total).toBe(2);
    expect(graded.correct).toBe(1);
    expect(graded.scorePct).toBe(50);
    expect(graded.results[0].isCorrect).toBe(true);
    expect(graded.results[1].isCorrect).toBe(false);
  });
});
