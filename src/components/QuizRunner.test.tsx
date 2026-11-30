import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QuizRunner } from "./QuizRunner";
import type { QuizQuestion } from "@/lib/quiz/engine";

const SAMPLE_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    type: "kana_identification",
    prompt: "Apa bacaan romaji dari huruf Hiragana ini?",
    japaneseTarget: "あ",
    options: ["a", "i", "u", "e"],
    correctAnswer: "a",
    explanationId: "あ dibaca 'a'.",
    jlptLevel: "N5",
    sourceProvenance: "KOTONOHA Kana",
    relatedItemType: "hiragana",
    relatedItemId: 1,
  },
];

describe("QuizRunner UI", () => {
  it("reveals feedback after submit, pops center celebration modal on completion, and triggers next generation", async () => {
    const onGenerateNext = vi.fn();
    render(
      <QuizRunner
        questions={SAMPLE_QUESTIONS}
        quizMode="hiragana"
        onGenerateNext={onGenerateNext}
      />
    );
    expect(screen.queryByText("あ dibaca 'a'.")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "a" }));
    fireEvent.click(screen.getByRole("button", { name: "Periksa Jawaban" }));

    expect(screen.getByText("Benar!")).toBeInTheDocument();
    expect(screen.getByText("あ dibaca 'a'.")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Selesaikan & Lihat Hasil/i }));
    });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Kuis Selesai!")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Buat Soal Baru" }));
    expect(onGenerateNext).toHaveBeenCalledTimes(1);
  });
});
