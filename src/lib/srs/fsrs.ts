import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from "ts-fsrs";
import type { RecallRating, SrsCardRow, SrsStatus } from "@/lib/types/japanese";

const FSRS_PARAMS = generatorParameters({
  request_retention: 0.9,
  maximum_interval: 3650,
  enable_fuzz: true,
  enable_short_term: true,
});

const scheduler = fsrs(FSRS_PARAMS);

export function stateToStatus(state: State): SrsStatus {
  switch (state) {
    case State.New:
      return "new";
    case State.Learning:
      return "learning";
    case State.Review:
      return "review";
    case State.Relearning:
      return "relearning";
    default:
      return "new";
  }
}

export function statusToState(status: SrsStatus): State {
  switch (status) {
    case "new":
      return State.New;
    case "learning":
      return State.Learning;
    case "review":
      return State.Review;
    case "relearning":
      return State.Relearning;
    case "suspended":
      return State.Review;
  }
}

export function ratingToGrade(rating: RecallRating): Grade {
  switch (rating) {
    case 1:
      return Rating.Again;
    case 2:
      return Rating.Hard;
    case 3:
      return Rating.Good;
    case 4:
      return Rating.Easy;
  }
}

export function dbRowToFsrsCard(row: SrsCardRow): Card {
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsed_days,
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: statusToState(row.status),
    last_review: row.last_review ? new Date(row.last_review) : undefined,
  };
}

export function createInitialFsrsCard(now: Date = new Date()): Card {
  return createEmptyCard(now);
}

export function scheduleNextReview(
  currentCard: Card,
  rating: RecallRating,
  now: Date = new Date()
) {
  const grade = ratingToGrade(rating);
  const result = scheduler.next(currentCard, now, grade);

  return {
    card: result.card,
    log: result.log,
    statusBefore: stateToStatus(currentCard.state),
    statusAfter: stateToStatus(result.card.state),
  };
}

export function previewIntervals(currentCard: Card, now: Date = new Date()) {
  const preview = scheduler.repeat(currentCard, now);
  return {
    again: preview[Rating.Again].card.scheduled_days,
    hard: preview[Rating.Hard].card.scheduled_days,
    good: preview[Rating.Good].card.scheduled_days,
    easy: preview[Rating.Easy].card.scheduled_days,
    dueDates: {
      1: preview[Rating.Again].card.due.toISOString(),
      2: preview[Rating.Hard].card.due.toISOString(),
      3: preview[Rating.Good].card.due.toISOString(),
      4: preview[Rating.Easy].card.due.toISOString(),
    },
  };
}

export function formatIntervalId(dueIso: string, now: Date = new Date()): string {
  const diffMs = Math.max(0, new Date(dueIso).getTime() - now.getTime());
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)} mnt`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} jam`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} hari`;
  const months = Math.round(days / 30);
  return `${months} bln`;
}

/**
 * Mastery requires repeated successful recall over time (never a single correct answer).
 */
export function isItemMastered(card: Pick<SrsCardRow, "status" | "reps" | "stability" | "lapses">): boolean {
  return (
    card.status === "review" &&
    card.reps >= 3 &&
    card.stability >= 7
  );
}
