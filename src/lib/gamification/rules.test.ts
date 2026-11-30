import { describe, expect, it } from "vitest";
import {
  calculateServerXp,
  computeRankFromXp,
  computeUpdatedStreak,
  getLocalDateString,
} from "./rules";

describe("Gamification Rules & Timezone-Safe Streaks", () => {
  it("computes learner ranks accurately from XP", () => {
    expect(computeRankFromXp(0).title).toBe("Pemula");
    expect(computeRankFromXp(150).title).toBe("Penjelajah Kana");
    expect(computeRankFromXp(12000).level).toBe(10);
  });

  it("applies diminishing returns to prevent XP farming", () => {
    const normal = calculateServerXp({
      activity: "srs_review",
      itemCount: 10,
      dailyXpEarnedSoFar: 50,
    });
    const throttled = calculateServerXp({
      activity: "srs_review",
      itemCount: 10,
      dailyXpEarnedSoFar: 650,
    });
    expect(normal).toBe(40);
    expect(throttled).toBeLessThan(normal);
  });

  it("increments streak on consecutive local days and keeps same-day idempotent", () => {
    const sameDay = computeUpdatedStreak({
      currentStreak: 4,
      longestStreak: 5,
      lastActiveLocalDate: "2026-11-30",
      todayLocalDate: "2026-11-30",
    });
    expect(sameDay.currentStreak).toBe(4);
    expect(sameDay.streakIncremented).toBe(false);

    const nextDay = computeUpdatedStreak({
      currentStreak: 4,
      longestStreak: 4,
      lastActiveLocalDate: "2026-11-30",
      todayLocalDate: "2026-12-01",
    });
    expect(nextDay.currentStreak).toBe(5);
    expect(nextDay.longestStreak).toBe(5);

    const broken = computeUpdatedStreak({
      currentStreak: 4,
      longestStreak: 8,
      lastActiveLocalDate: "2026-11-27",
      todayLocalDate: "2026-11-30",
    });
    expect(broken.currentStreak).toBe(1);
    expect(broken.longestStreak).toBe(8);
  });

  it("formats local date consistently in Asia/Jakarta", () => {
    // 2026-11-30T18:00:00Z is 2026-12-01 01:00 WIB (UTC+7)
    const utcEvening = new Date("2026-11-30T18:00:00Z");
    expect(getLocalDateString(utcEvening, "Asia/Jakarta")).toBe("2026-12-01");
  });
});
