import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FlashcardSession, type FlashcardItem } from "./FlashcardSession";

const SAMPLE_CARDS: FlashcardItem[] = [
  {
    id: 1,
    item_type: "kanji",
    item_id: 10,
    status: "new",
    content: {
      front: "日",
      furigana: "ひ",
      romaji: "hi · nichi",
      reading: "On: ニチ · Kun: ひ",
      meaning: "hari, matahari",
      extra: "JLPT N5",
    },
  },
];

describe("FlashcardSession UI", () => {
  it("shows furigana and romaji hints, flips card, and calls onRate when user rates recall", async () => {
    const onRate = vi.fn().mockResolvedValue(undefined);
    render(<FlashcardSession cards={SAMPLE_CARDS} onRate={onRate} />);

    expect(screen.getAllByText("ひ").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("hi · nichi").length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("button", { name: /Tampilkan Jawaban/i }));
    const goodBtn = screen.getByRole("button", { name: /Baik/i });
    await act(async () => {
      fireEvent.click(goodBtn);
    });

    expect(onRate).toHaveBeenCalledWith(SAMPLE_CARDS[0], 3);
  });
});
