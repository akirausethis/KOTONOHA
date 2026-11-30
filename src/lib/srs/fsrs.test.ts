import { describe, expect, it } from "vitest";
import {
  createInitialFsrsCard,
  isItemMastered,
  previewIntervals,
  scheduleNextReview,
  stateToStatus,
} from "./fsrs";

describe("FSRS-5 Spaced Repetition Scheduler", () => {
  it("transitions new card to learning/review and increases stability on Good/Easy", () => {
    const now = new Date("2026-11-30T03:00:00Z");
    const empty = createInitialFsrsCard(now);
    expect(stateToStatus(empty.state)).toBe("new");

    const goodRes = scheduleNextReview(empty, 3, now);
    expect(["learning", "review"]).toContain(goodRes.statusAfter);
    expect(goodRes.card.reps).toBe(1);
    expect(goodRes.card.stability).toBeGreaterThan(0);

    const easyRes = scheduleNextReview(empty, 4, now);
    expect(easyRes.card.stability).toBeGreaterThanOrEqual(goodRes.card.stability);
  });

  it("handles lapses and relearning on Again rating", () => {
    const t0 = new Date("2026-11-30T03:00:00Z");
    let card = createInitialFsrsCard(t0);
    card = scheduleNextReview(card, 4, t0).card;
    const t1 = new Date(card.due);
    card = scheduleNextReview(card, 3, t1).card;
    const t2 = new Date(card.due);
    const lapseRes = scheduleNextReview(card, 1, t2);
    expect(lapseRes.card.lapses).toBeGreaterThanOrEqual(1);
    expect(["learning", "relearning"]).toContain(lapseRes.statusAfter);
  });

  it("previews due dates for all 4 recall ratings", () => {
    const now = new Date("2026-11-30T03:00:00Z");
    const card = createInitialFsrsCard(now);
    const preview = previewIntervals(card, now);
    expect(Object.keys(preview.dueDates)).toEqual(["1", "2", "3", "4"]);
  });

  it("does not grant mastery after only one correct answer", () => {
    expect(
      isItemMastered({ status: "review", reps: 1, stability: 3, lapses: 0 })
    ).toBe(false);
    expect(
      isItemMastered({ status: "review", reps: 4, stability: 12, lapses: 0 })
    ).toBe(true);
  });
});
