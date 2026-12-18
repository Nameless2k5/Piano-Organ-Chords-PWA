import { describe, expect, it } from 'vitest';
import { buildChord } from '../../theory/chords';
import {
  createSrsCard,
  getDueCards,
  recordChordMistake,
  reviewSrsCard,
  updateStreak,
} from '../srs';

describe('Spaced Repetition (SRS) & Streak Logic', () => {
  it('immediately queues mistaken chords and prioritizes high wrongCount', () => {
    const now = 1_700_000_000_000;
    const cMaj = buildChord({ root: 'C', quality: 'maj' });
    const g7 = buildChord({ root: 'G', quality: '7' });

    const cardC = recordChordMistake(undefined, cMaj, now);
    let cardG = recordChordMistake(undefined, g7, now);
    cardG = recordChordMistake(cardG, g7, now + 100);

    expect(cardC.dueAt).toBe(now);
    expect(cardG.wrongCount).toBe(2);

    const due = getDueCards([cardC, cardG], now + 200);
    expect(due[0].chordId).toBe(cardG.chordId);
  });

  it('expands interval on good/easy SM-2 reviews and resets on lapse', () => {
    const now = 1_700_000_000_000;
    const card0 = createSrsCard(buildChord({ root: 'A', quality: 'min' }), now);

    const card1 = reviewSrsCard(card0, 4, now);
    expect(card1.intervalDays).toBe(1);
    expect(card1.repetitions).toBe(1);

    const card2 = reviewSrsCard(card1, 4, now + 86_400_000);
    expect(card2.intervalDays).toBe(3);
    expect(card2.repetitions).toBe(2);

    const lapsed = reviewSrsCard(card2, 1, now + 4 * 86_400_000);
    expect(lapsed.intervalDays).toBe(0);
    expect(lapsed.repetitions).toBe(0);
  });

  it('tracks daily practice streaks accurately', () => {
    const s1 = updateStreak(undefined, '2026-12-16');
    expect(s1.currentStreak).toBe(1);

    const sSame = updateStreak(s1, '2026-12-16');
    expect(sSame.currentStreak).toBe(1);

    const sNext = updateStreak(s1, '2026-12-17');
    expect(sNext.currentStreak).toBe(2);
    expect(sNext.longestStreak).toBe(2);

    const sBroken = updateStreak(sNext, '2026-12-19');
    expect(sBroken.currentStreak).toBe(1);
    expect(sBroken.longestStreak).toBe(2);
  });
});
