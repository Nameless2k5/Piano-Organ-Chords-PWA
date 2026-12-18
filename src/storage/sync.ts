import {
  DEFAULT_PREFERENCES,
  type LessonProgressRecord,
  type QuizResultRecord,
  type SyncSnapshot,
  type UserPreferences,
} from './db';
import type { SrsCard, StreakMeta } from './srs';
import type { Progression } from '../theory/types';

export const SYNC_API_BASE_URL =
  import.meta.env?.VITE_SYNC_API_URL || 'https://piano-organ-sync-api.huyphan-sap.workers.dev';

const SYNC_CODE_REGEX = /^HOP-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;

export function normalizeSyncCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^[2-9A-HJ-NP-Z]{8}$/.test(cleaned)) {
    return `HOP-${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}`;
  }
  return cleaned;
}

export function isValidSyncCode(code: string): boolean {
  return SYNC_CODE_REGEX.test(normalizeSyncCode(code));
}

export function mergeSnapshots(
  local: SyncSnapshot,
  remote: SyncSnapshot,
  deletedSrsIds: Set<string> = new Set(),
  deletedProgressionIds: Set<string> = new Set(),
): SyncSnapshot {
  // 1. Lesson progress: union stages, max accuracy, latest updatedAt
  const lessonMap = new Map<string, LessonProgressRecord>();
  for (const item of remote.lessonProgress) {
    lessonMap.set(item.lessonId, item);
  }
  for (const item of local.lessonProgress) {
    const prev = lessonMap.get(item.lessonId);
    if (!prev) {
      lessonMap.set(item.lessonId, item);
    } else {
      const completedStages = Array.from(
        new Set([...prev.completedStages, ...item.completedStages]),
      );
      const completedAtCandidates = [prev.completedAt, item.completedAt].filter(
        (v): v is number => typeof v === 'number' && v > 0,
      );
      lessonMap.set(item.lessonId, {
        lessonId: item.lessonId,
        level: item.level ?? prev.level,
        completedStages,
        bestAccuracy: Math.max(prev.bestAccuracy ?? 0, item.bestAccuracy ?? 0),
        ...(completedAtCandidates.length > 0
          ? { completedAt: Math.min(...completedAtCandidates) }
          : {}),
        updatedAt: Math.max(prev.updatedAt ?? 0, item.updatedAt ?? 0),
      });
    }
  }

  // 2. SRS cards: latest lastReviewedAt wins, respect explicit deletions
  const srsMap = new Map<string, SrsCard>();
  for (const card of remote.srsCards) {
    if (!deletedSrsIds.has(card.chordId)) {
      srsMap.set(card.chordId, card);
    }
  }
  for (const card of local.srsCards) {
    if (deletedSrsIds.has(card.chordId)) continue;
    const prev = srsMap.get(card.chordId);
    if (!prev || (card.lastReviewedAt ?? 0) >= (prev.lastReviewedAt ?? 0)) {
      srsMap.set(card.chordId, card);
    }
  }

  // 3. Progressions: latest updatedAt wins, respect explicit deletions
  const progMap = new Map<string, Progression>();
  for (const p of remote.progressions) {
    if (!deletedProgressionIds.has(p.id)) {
      progMap.set(p.id, p);
    }
  }
  for (const p of local.progressions) {
    if (deletedProgressionIds.has(p.id)) continue;
    const prev = progMap.get(p.id);
    if (!prev || (p.updatedAt ?? 0) >= (prev.updatedAt ?? 0)) {
      progMap.set(p.id, p);
    }
  }

  // 4. Quiz results: deduplicate by (type, timestamp)
  const quizMap = new Map<string, QuizResultRecord>();
  for (const q of [...remote.quizResults, ...local.quizResults]) {
    const key = `${q.type}:${q.timestamp}`;
    if (!quizMap.has(key)) {
      quizMap.set(key, q);
    }
  }
  const quizResults = [...quizMap.values()]
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-50);

  // 5. Streak: keep most recent practice date & max longestStreak
  const rDate = remote.streak.lastPracticeDate || '';
  const lDate = local.streak.lastPracticeDate || '';
  const newestStreak = lDate >= rDate ? local.streak : remote.streak;
  const streak: StreakMeta = {
    currentStreak:
      lDate === rDate
        ? Math.max(remote.streak.currentStreak ?? 0, local.streak.currentStreak ?? 0)
        : newestStreak.currentStreak ?? 0,
    longestStreak: Math.max(
      remote.streak.longestStreak ?? 0,
      local.streak.longestStreak ?? 0,
    ),
    lastPracticeDate: lDate >= rDate ? lDate : rDate,
  };

  const preferences: UserPreferences | undefined =
    local.preferences || remote.preferences
      ? {
          ...DEFAULT_PREFERENCES,
          ...(remote.preferences ?? {}),
          ...(local.preferences ?? {}),
        }
      : undefined;

  return {
    lessonProgress: [...lessonMap.values()],
    srsCards: [...srsMap.values()],
    progressions: [...progMap.values()],
    quizResults,
    streak,
    preferences,
  };
}

export interface CloudSyncResponse {
  ok: boolean;
  syncCode: string;
  updatedAt: number;
  snapshot: SyncSnapshot;
  error?: string;
}

async function parseSyncResponse(res: Response): Promise<CloudSyncResponse> {
  const data = (await res.json().catch(() => null)) as CloudSyncResponse | null;
  if (!res.ok || !data || !data.ok) {
    throw new Error(data?.error || `Lỗi đồng bộ (${res.status}).`);
  }
  return data;
}

export async function createCloudSync(snapshot: SyncSnapshot): Promise<CloudSyncResponse> {
  const res = await fetch(`${SYNC_API_BASE_URL}/api/sync/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ snapshot }),
  });
  return parseSyncResponse(res);
}

export async function fetchCloudSnapshot(syncCode: string): Promise<CloudSyncResponse> {
  const normalized = normalizeSyncCode(syncCode);
  const res = await fetch(`${SYNC_API_BASE_URL}/api/sync/${encodeURIComponent(normalized)}`, {
    method: 'GET',
  });
  return parseSyncResponse(res);
}

export async function syncWithCloud(
  syncCode: string,
  snapshot: SyncSnapshot,
  options?: { deletedSrsIds?: string[]; deletedProgressionIds?: string[] },
): Promise<CloudSyncResponse> {
  const normalized = normalizeSyncCode(syncCode);
  const res = await fetch(`${SYNC_API_BASE_URL}/api/sync/${encodeURIComponent(normalized)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      snapshot,
      deletedSrsIds: options?.deletedSrsIds ?? [],
      deletedProgressionIds: options?.deletedProgressionIds ?? [],
    }),
  });
  return parseSyncResponse(res);
}
