import type { ChordDefinition } from '../theory/types';

export interface SrsCard {
  chordId: string;
  chord: ChordDefinition;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  wrongCount: number;
  rightCount: number;
  lastReviewedAt: number;
}

export interface StreakMeta {
  currentStreak: number;
  longestStreak: number;
  lastPracticeDate: string; // YYYY-MM-DD
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function createSrsCard(chord: ChordDefinition, now = Date.now()): SrsCard {
  return {
    chordId: chord.chordId,
    chord,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: now,
    wrongCount: 0,
    rightCount: 0,
    lastReviewedAt: now,
  };
}

/**
 * Automatically queues a chord for immediate SRS review when the learner makes mistakes.
 */
export function recordChordMistake(
  existing: SrsCard | undefined,
  chord: ChordDefinition,
  now = Date.now(),
): SrsCard {
  const base = existing ?? createSrsCard(chord, now);
  return {
    ...base,
    chord,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: Math.max(1.3, Number((base.easeFactor - 0.15).toFixed(2))),
    wrongCount: base.wrongCount + 1,
    dueAt: now,
    lastReviewedAt: now,
  };
}

/**
 * SM-2 quality rating:
 * 1 = Quên / Sai, 3 = Khó, 4 = Tốt, 5 = Rất dễ
 */
export function reviewSrsCard(
  card: SrsCard,
  quality: 1 | 3 | 4 | 5,
  now = Date.now(),
): SrsCard {
  let { easeFactor, intervalDays, repetitions, wrongCount, rightCount } = card;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 0;
    wrongCount += 1;
  } else {
    rightCount += 1;
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitions += 1;
  }

  const efDelta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  easeFactor = Math.max(1.3, Number((easeFactor + efDelta).toFixed(2)));

  const dueAt = intervalDays === 0 ? now + 10 * 60 * 1000 : now + intervalDays * DAY_MS;

  return {
    ...card,
    easeFactor,
    intervalDays,
    repetitions,
    wrongCount,
    rightCount,
    dueAt,
    lastReviewedAt: now,
  };
}

export function getDueCards(cards: SrsCard[], now = Date.now()): SrsCard[] {
  return cards
    .filter((c) => c.dueAt <= now)
    .sort((a, b) => {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return a.dueAt - b.dueAt;
    });
}

export function getTodayIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function updateStreak(prev: StreakMeta | undefined, todayIsoDate: string): StreakMeta {
  if (!prev || !prev.lastPracticeDate) {
    return {
      currentStreak: 1,
      longestStreak: 1,
      lastPracticeDate: todayIsoDate,
    };
  }

  if (prev.lastPracticeDate === todayIsoDate) {
    return prev;
  }

  const prevDate = new Date(`${prev.lastPracticeDate}T00:00:00Z`);
  const nextDate = new Date(`${todayIsoDate}T00:00:00Z`);
  const diffDays = Math.round((nextDate.getTime() - prevDate.getTime()) / DAY_MS);

  const nextStreak = diffDays === 1 ? prev.currentStreak + 1 : 1;
  return {
    currentStreak: nextStreak,
    longestStreak: Math.max(prev.longestStreak, nextStreak),
    lastPracticeDate: todayIsoDate,
  };
}
