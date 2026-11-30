export interface LearnerRank {
  level: number;
  title: string;
  minXp: number;
  nextLevelXp: number | null;
}

export const KOTONOHA_RANKS: LearnerRank[] = [
  { level: 1, title: "Pemula", minXp: 0, nextLevelXp: 150 },
  { level: 2, title: "Penjelajah Kana", minXp: 150, nextLevelXp: 400 },
  { level: 3, title: "Pengumpul Kata", minXp: 400, nextLevelXp: 800 },
  { level: 4, title: "Magang Kanji", minXp: 800, nextLevelXp: 1400 },
  { level: 5, title: "Praktisi Kanji", minXp: 1400, nextLevelXp: 2300 },
  { level: 6, title: "Cendekia Tata Bahasa", minXp: 2300, nextLevelXp: 3600 },
  { level: 7, title: "Penggemar Bahasa Jepang", minXp: 3600, nextLevelXp: 5400 },
  { level: 8, title: "Penantang JLPT", minXp: 5400, nextLevelXp: 8000 },
  { level: 9, title: "Pembelajar Mahir", minXp: 8000, nextLevelXp: 12000 },
  { level: 10, title: "Master Kotonoha", minXp: 12000, nextLevelXp: null },
];

export function computeRankFromXp(totalXp: number): LearnerRank {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let matched = KOTONOHA_RANKS[0];
  for (const rank of KOTONOHA_RANKS) {
    if (safeXp >= rank.minXp) {
      matched = rank;
    }
  }
  return matched;
}

export type XpActivityType =
  | "srs_review"
  | "lesson_complete"
  | "quiz_complete"
  | "reading_complete"
  | "writing_practice"
  | "mission_claim";

export interface XpAwardInput {
  activity: XpActivityType;
  accuracyPct?: number;
  itemCount?: number;
  dailyXpEarnedSoFar?: number;
}

/**
 * Server-side XP calculator with anti-farming caps.
 * Prevents excessive XP from trivially repeating easy items.
 */
export function calculateServerXp(input: XpAwardInput): number {
  const { activity, accuracyPct = 100, itemCount = 1, dailyXpEarnedSoFar = 0 } = input;
  let base = 0;

  switch (activity) {
    case "srs_review":
      // 4 XP per reviewed card, capped at 60 XP per batch
      base = Math.min(60, Math.max(2, itemCount * 4));
      break;
    case "lesson_complete":
      base = 25;
      break;
    case "quiz_complete":
      base = accuracyPct >= 80 ? 30 : accuracyPct >= 50 ? 18 : 8;
      break;
    case "reading_complete":
      base = accuracyPct >= 70 ? 35 : 15;
      break;
    case "writing_practice":
      base = Math.min(20, Math.max(3, itemCount * 3));
      break;
    case "mission_claim":
      base = 35;
      break;
  }

  // Soft diminishing returns above 400 XP/day to discourage mindless farming
  if (dailyXpEarnedSoFar >= 600) {
    return Math.max(1, Math.floor(base * 0.25));
  }
  if (dailyXpEarnedSoFar >= 400) {
    return Math.max(2, Math.floor(base * 0.5));
  }
  return base;
}

/**
 * Compute YYYY-MM-DD in the user's configured timezone so streaks never reset on UTC midnight mismatches.
 */
export function getLocalDateString(date: Date, timeZone: string = "Asia/Jakarta"): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function computeUpdatedStreak(params: {
  currentStreak: number;
  longestStreak: number;
  lastActiveLocalDate: string | null;
  todayLocalDate: string;
}): {
  currentStreak: number;
  longestStreak: number;
  lastActiveLocalDate: string;
  streakIncremented: boolean;
} {
  const { currentStreak, longestStreak, lastActiveLocalDate, todayLocalDate } = params;

  if (lastActiveLocalDate === todayLocalDate) {
    return {
      currentStreak,
      longestStreak: Math.max(longestStreak, currentStreak),
      lastActiveLocalDate: todayLocalDate,
      streakIncremented: false,
    };
  }

  if (lastActiveLocalDate) {
    const prev = new Date(`${lastActiveLocalDate}T00:00:00Z`);
    const curr = new Date(`${todayLocalDate}T00:00:00Z`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diffDays === 1) {
      const nextStreak = currentStreak + 1;
      return {
        currentStreak: nextStreak,
        longestStreak: Math.max(longestStreak, nextStreak),
        lastActiveLocalDate: todayLocalDate,
        streakIncremented: true,
      };
    }
  }

  const resetStreak = 1;
  return {
    currentStreak: resetStreak,
    longestStreak: Math.max(longestStreak, resetStreak),
    lastActiveLocalDate: todayLocalDate,
    streakIncremented: true,
  };
}
