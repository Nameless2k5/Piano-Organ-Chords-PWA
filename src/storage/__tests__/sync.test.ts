import { describe, expect, it } from 'vitest';
import { buildChord } from '../../theory/chords';
import { DEFAULT_PREFERENCES, type SyncSnapshot } from '../db';
import { createSrsCard } from '../srs';
import { isValidSyncCode, mergeSnapshots, normalizeSyncCode } from '../sync';

describe('Cloudflare D1 Sync Code & Snapshot Merge', () => {
  it('normalizes and validates Sync Codes cleanly', () => {
    expect(normalizeSyncCode(' hop-abcd-2345 ')).toBe('HOP-ABCD-2345');
    expect(normalizeSyncCode('abcd2345')).toBe('HOP-ABCD-2345');
    expect(isValidSyncCode('HOP-ABCD-2345')).toBe(true);
    expect(isValidSyncCode('HOP-01IO-1234')).toBe(false); // 0, 1, I, O excluded
    expect(isValidSyncCode('invalid')).toBe(false);
  });

  it('merges lesson stages, SRS cards, progressions, and streaks without losing progress', () => {
    const cMaj = buildChord({ root: 'C', quality: 'maj' });
    const g7 = buildChord({ root: 'G', quality: '7' });

    const local: SyncSnapshot = {
      lessonProgress: [
        {
          lessonId: 'l2-canon-i-v-vi-iv',
          level: 2,
          completedStages: ['theory', 'guided'],
          bestAccuracy: 85,
          updatedAt: 2000,
        },
      ],
      srsCards: [
        { ...createSrsCard(cMaj, 1000), rightCount: 2, lastReviewedAt: 5000 },
      ],
      progressions: [
        {
          id: 'p1',
          name: 'Local Updated',
          bpm: 80,
          timeSignature: '4/4',
          instrument: 'piano',
          steps: [{ id: 's1', chord: cMaj, beats: 4 }],
          createdAt: 100,
          updatedAt: 3000,
        },
      ],
      quizResults: [{ type: 'ear-training', level: 2, score: 4, total: 4, accuracy: 100, timestamp: 111 }],
      streak: { currentStreak: 3, longestStreak: 5, lastPracticeDate: '2026-12-18' },
      preferences: DEFAULT_PREFERENCES,
    };

    const remote: SyncSnapshot = {
      lessonProgress: [
        {
          lessonId: 'l2-canon-i-v-vi-iv',
          level: 2,
          completedStages: ['listen', 'ear'],
          bestAccuracy: 92,
          updatedAt: 1500,
        },
      ],
      srsCards: [
        { ...createSrsCard(cMaj, 1000), rightCount: 1, lastReviewedAt: 2000 },
        { ...createSrsCard(g7, 1000), wrongCount: 1, lastReviewedAt: 4000 },
      ],
      progressions: [
        {
          id: 'p1',
          name: 'Old Remote',
          bpm: 72,
          timeSignature: '4/4',
          instrument: 'piano',
          steps: [{ id: 's1', chord: cMaj, beats: 4 }],
          createdAt: 100,
          updatedAt: 1000,
        },
      ],
      quizResults: [{ type: 'ear-training', level: 2, score: 4, total: 4, accuracy: 100, timestamp: 111 }],
      streak: { currentStreak: 2, longestStreak: 7, lastPracticeDate: '2026-12-17' },
    };

    const merged = mergeSnapshots(local, remote);
    expect(merged.lessonProgress[0].completedStages.sort()).toEqual([
      'ear',
      'guided',
      'listen',
      'theory',
    ]);
    expect(merged.lessonProgress[0].bestAccuracy).toBe(92);
    expect(merged.srsCards.length).toBe(2);
    expect(merged.srsCards.find((c) => c.chordId === cMaj.chordId)?.rightCount).toBe(2);
    expect(merged.progressions[0].name).toBe('Local Updated');
    expect(merged.quizResults.length).toBe(1);
    expect(merged.streak.currentStreak).toBe(3);
    expect(merged.streak.longestStreak).toBe(7);
  });
});
