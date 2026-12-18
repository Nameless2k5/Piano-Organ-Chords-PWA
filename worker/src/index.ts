export interface Env {
  DB: D1Database;
}

const SYNC_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const SYNC_CODE_REGEX = /^HOP-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;
const MAX_BODY_BYTES = 512 * 1024;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

function normalizeSyncCode(raw: string): string {
  return decodeURIComponent(raw).trim().toUpperCase();
}

function generateSyncCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let chars = '';
  for (let i = 0; i < 8; i++) {
    chars += SYNC_ALPHABET[bytes[i] % SYNC_ALPHABET.length];
  }
  return `HOP-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

interface LessonProgressItem {
  lessonId: string;
  level: number;
  completedStages: string[];
  bestAccuracy: number;
  completedAt?: number;
  updatedAt: number;
}

interface SrsCardItem {
  chordId: string;
  chord: Record<string, unknown>;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  wrongCount: number;
  rightCount: number;
  lastReviewedAt: number;
}

interface ProgressionItem {
  id: string;
  updatedAt: number;
  [key: string]: unknown;
}

interface QuizResultItem {
  type: string;
  level: number;
  score: number;
  total: number;
  accuracy: number;
  timestamp: number;
}

interface StreakItem {
  currentStreak: number;
  longestStreak: number;
  lastPracticeDate: string;
}

interface SyncSnapshot {
  lessonProgress: LessonProgressItem[];
  srsCards: SrsCardItem[];
  progressions: ProgressionItem[];
  quizResults: QuizResultItem[];
  streak: StreakItem;
  preferences?: Record<string, unknown>;
}

function emptySnapshot(): SyncSnapshot {
  return {
    lessonProgress: [],
    srsCards: [],
    progressions: [],
    quizResults: [],
    streak: { currentStreak: 0, longestStreak: 0, lastPracticeDate: '' },
    preferences: undefined,
  };
}

function sanitizeSnapshot(raw: unknown): SyncSnapshot {
  if (!raw || typeof raw !== 'object') return emptySnapshot();
  const obj = raw as Record<string, unknown>;
  const streakRaw = (obj.streak && typeof obj.streak === 'object' ? obj.streak : {}) as Record<
    string,
    unknown
  >;
  return {
    lessonProgress: Array.isArray(obj.lessonProgress)
      ? (obj.lessonProgress as LessonProgressItem[])
      : [],
    srsCards: Array.isArray(obj.srsCards) ? (obj.srsCards as SrsCardItem[]) : [],
    progressions: Array.isArray(obj.progressions) ? (obj.progressions as ProgressionItem[]) : [],
    quizResults: Array.isArray(obj.quizResults) ? (obj.quizResults as QuizResultItem[]) : [],
    streak: {
      currentStreak: Number(streakRaw.currentStreak || 0),
      longestStreak: Number(streakRaw.longestStreak || 0),
      lastPracticeDate:
        typeof streakRaw.lastPracticeDate === 'string' ? streakRaw.lastPracticeDate : '',
    },
    preferences:
      obj.preferences && typeof obj.preferences === 'object'
        ? (obj.preferences as Record<string, unknown>)
        : undefined,
  };
}

function mergeSnapshots(
  remote: SyncSnapshot,
  incoming: SyncSnapshot,
  deletedSrsIds: Set<string>,
  deletedProgressionIds: Set<string>,
): SyncSnapshot {
  // 1. Lesson progress: union stages, max accuracy, latest updatedAt
  const lessonMap = new Map<string, LessonProgressItem>();
  for (const item of remote.lessonProgress) {
    lessonMap.set(item.lessonId, item);
  }
  for (const item of incoming.lessonProgress) {
    const prev = lessonMap.get(item.lessonId);
    if (!prev) {
      lessonMap.set(item.lessonId, item);
    } else {
      const stages = Array.from(
        new Set([...(prev.completedStages || []), ...(item.completedStages || [])]),
      );
      const completedAtCandidates = [prev.completedAt, item.completedAt].filter(
        (v): v is number => typeof v === 'number' && v > 0,
      );
      lessonMap.set(item.lessonId, {
        lessonId: item.lessonId,
        level: item.level ?? prev.level,
        completedStages: stages,
        bestAccuracy: Math.max(prev.bestAccuracy || 0, item.bestAccuracy || 0),
        ...(completedAtCandidates.length > 0
          ? { completedAt: Math.min(...completedAtCandidates) }
          : {}),
        updatedAt: Math.max(prev.updatedAt || 0, item.updatedAt || 0),
      });
    }
  }

  // 2. SRS cards: latest lastReviewedAt wins, respect deletions
  const srsMap = new Map<string, SrsCardItem>();
  for (const card of remote.srsCards) {
    if (!deletedSrsIds.has(card.chordId)) {
      srsMap.set(card.chordId, card);
    }
  }
  for (const card of incoming.srsCards) {
    if (deletedSrsIds.has(card.chordId)) continue;
    const prev = srsMap.get(card.chordId);
    if (!prev || (card.lastReviewedAt || 0) >= (prev.lastReviewedAt || 0)) {
      srsMap.set(card.chordId, card);
    }
  }

  // 3. Progressions: latest updatedAt wins, respect deletions
  const progMap = new Map<string, ProgressionItem>();
  for (const p of remote.progressions) {
    if (!deletedProgressionIds.has(p.id)) {
      progMap.set(p.id, p);
    }
  }
  for (const p of incoming.progressions) {
    if (deletedProgressionIds.has(p.id)) continue;
    const prev = progMap.get(p.id);
    if (!prev || (p.updatedAt || 0) >= (prev.updatedAt || 0)) {
      progMap.set(p.id, p);
    }
  }

  // 4. Quiz results: deduplicate by (type, timestamp) and keep newest 50
  const quizMap = new Map<string, QuizResultItem>();
  for (const q of [...remote.quizResults, ...incoming.quizResults]) {
    const key = `${q.type}:${q.timestamp}`;
    if (!quizMap.has(key)) {
      quizMap.set(key, q);
    }
  }
  const mergedQuizzes = [...quizMap.values()]
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-50);

  // 5. Streak: keep most recent practice date & max longestStreak
  const rDate = remote.streak.lastPracticeDate || '';
  const iDate = incoming.streak.lastPracticeDate || '';
  const newestStreak = iDate >= rDate ? incoming.streak : remote.streak;
  const mergedStreak: StreakItem = {
    currentStreak:
      iDate === rDate
        ? Math.max(remote.streak.currentStreak || 0, incoming.streak.currentStreak || 0)
        : newestStreak.currentStreak || 0,
    longestStreak: Math.max(
      remote.streak.longestStreak || 0,
      incoming.streak.longestStreak || 0,
    ),
    lastPracticeDate: iDate >= rDate ? iDate : rDate,
  };

  return {
    lessonProgress: [...lessonMap.values()],
    srsCards: [...srsMap.values()],
    progressions: [...progMap.values()],
    quizResults: mergedQuizzes,
    streak: mergedStreak,
    preferences: incoming.preferences ?? remote.preferences,
  };
}

async function loadSnapshotFromD1(
  db: D1Database,
  syncCode: string,
): Promise<{ updatedAt: number; snapshot: SyncSnapshot } | null> {
  const profile = await db
    .prepare(
      'SELECT sync_code, streak_json, preferences_json, updated_at FROM sync_profiles WHERE sync_code = ?',
    )
    .bind(syncCode)
    .first<{
      sync_code: string;
      streak_json: string;
      preferences_json: string;
      updated_at: number;
    }>();

  if (!profile) return null;

  const [lessonsRes, srsRes, progsRes, quizRes] = await Promise.all([
    db
      .prepare(
        'SELECT lesson_id, level, completed_stages_json, best_accuracy, completed_at, updated_at FROM lesson_progress WHERE sync_code = ?',
      )
      .bind(syncCode)
      .all<{
        lesson_id: string;
        level: number;
        completed_stages_json: string;
        best_accuracy: number;
        completed_at: number | null;
        updated_at: number;
      }>(),
    db
      .prepare(
        'SELECT chord_id, chord_json, ease_factor, interval_days, repetitions, due_at, wrong_count, right_count, last_reviewed_at FROM srs_cards WHERE sync_code = ?',
      )
      .bind(syncCode)
      .all<{
        chord_id: string;
        chord_json: string;
        ease_factor: number;
        interval_days: number;
        repetitions: number;
        due_at: number;
        wrong_count: number;
        right_count: number;
        last_reviewed_at: number;
      }>(),
    db
      .prepare('SELECT id, payload_json, updated_at FROM progressions WHERE sync_code = ?')
      .bind(syncCode)
      .all<{ id: string; payload_json: string; updated_at: number }>(),
    db
      .prepare(
        'SELECT type, level, score, total, accuracy, timestamp FROM quiz_results WHERE sync_code = ? ORDER BY timestamp ASC',
      )
      .bind(syncCode)
      .all<QuizResultItem>(),
  ]);

  const lessonProgress: LessonProgressItem[] = (lessonsRes.results || []).map((row) => ({
    lessonId: row.lesson_id,
    level: row.level,
    completedStages: JSON.parse(row.completed_stages_json || '[]'),
    bestAccuracy: row.best_accuracy,
    ...(row.completed_at !== null ? { completedAt: row.completed_at } : {}),
    updatedAt: row.updated_at,
  }));

  const srsCards: SrsCardItem[] = (srsRes.results || []).map((row) => ({
    chordId: row.chord_id,
    chord: JSON.parse(row.chord_json || '{}'),
    easeFactor: row.ease_factor,
    intervalDays: row.interval_days,
    repetitions: row.repetitions,
    dueAt: row.due_at,
    wrongCount: row.wrong_count,
    rightCount: row.right_count,
    lastReviewedAt: row.last_reviewed_at,
  }));

  const progressions: ProgressionItem[] = (progsRes.results || []).map((row) =>
    JSON.parse(row.payload_json || '{}'),
  );

  let streak: StreakItem = { currentStreak: 0, longestStreak: 0, lastPracticeDate: '' };
  try {
    streak = JSON.parse(profile.streak_json);
  } catch {
    // Keep default streak
  }

  let preferences: Record<string, unknown> | undefined;
  try {
    const parsed = JSON.parse(profile.preferences_json);
    if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
      preferences = parsed;
    }
  } catch {
    preferences = undefined;
  }

  return {
    updatedAt: profile.updated_at,
    snapshot: {
      lessonProgress,
      srsCards,
      progressions,
      quizResults: quizRes.results || [],
      streak,
      preferences,
    },
  };
}

async function persistSnapshotToD1(
  db: D1Database,
  syncCode: string,
  snapshot: SyncSnapshot,
  deletedSrsIds: Set<string>,
  deletedProgressionIds: Set<string>,
  now: number,
): Promise<void> {
  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO sync_profiles (sync_code, streak_json, preferences_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(sync_code) DO UPDATE SET
           streak_json = excluded.streak_json,
           preferences_json = excluded.preferences_json,
           updated_at = excluded.updated_at`,
      )
      .bind(
        syncCode,
        JSON.stringify(snapshot.streak),
        JSON.stringify(snapshot.preferences ?? {}),
        now,
        now,
      ),
  ];

  for (const item of snapshot.lessonProgress) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO lesson_progress (sync_code, lesson_id, level, completed_stages_json, best_accuracy, completed_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(sync_code, lesson_id) DO UPDATE SET
             level = excluded.level,
             completed_stages_json = excluded.completed_stages_json,
             best_accuracy = excluded.best_accuracy,
             completed_at = excluded.completed_at,
             updated_at = excluded.updated_at`,
        )
        .bind(
          syncCode,
          item.lessonId,
          item.level,
          JSON.stringify(item.completedStages || []),
          item.bestAccuracy ?? 0,
          item.completedAt ?? null,
          item.updatedAt ?? now,
        ),
    );
  }

  for (const id of deletedSrsIds) {
    stmts.push(
      db.prepare('DELETE FROM srs_cards WHERE sync_code = ? AND chord_id = ?').bind(syncCode, id),
    );
  }

  for (const card of snapshot.srsCards) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO srs_cards (sync_code, chord_id, chord_json, ease_factor, interval_days, repetitions, due_at, wrong_count, right_count, last_reviewed_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(sync_code, chord_id) DO UPDATE SET
             chord_json = excluded.chord_json,
             ease_factor = excluded.ease_factor,
             interval_days = excluded.interval_days,
             repetitions = excluded.repetitions,
             due_at = excluded.due_at,
             wrong_count = excluded.wrong_count,
             right_count = excluded.right_count,
             last_reviewed_at = excluded.last_reviewed_at`,
        )
        .bind(
          syncCode,
          card.chordId,
          JSON.stringify(card.chord),
          card.easeFactor,
          card.intervalDays,
          card.repetitions,
          card.dueAt,
          card.wrongCount,
          card.rightCount,
          card.lastReviewedAt,
        ),
    );
  }

  for (const id of deletedProgressionIds) {
    stmts.push(
      db.prepare('DELETE FROM progressions WHERE sync_code = ? AND id = ?').bind(syncCode, id),
    );
  }

  for (const prog of snapshot.progressions) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO progressions (sync_code, id, payload_json, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(sync_code, id) DO UPDATE SET
             payload_json = excluded.payload_json,
             updated_at = excluded.updated_at`,
        )
        .bind(syncCode, prog.id, JSON.stringify(prog), prog.updatedAt ?? now),
    );
  }

  for (const quiz of snapshot.quizResults) {
    const clientKey = `${quiz.type}:${quiz.timestamp}`;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO quiz_results (sync_code, client_key, type, level, score, total, accuracy, timestamp)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          syncCode,
          clientKey,
          quiz.type,
          quiz.level,
          quiz.score,
          quiz.total,
          quiz.accuracy,
          quiz.timestamp,
        ),
    );
  }

  await db.batch(stmts);
}

async function readJsonBody(request: Request): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
    return { ok: false, response: jsonResponse({ ok: false, error: 'Payload quá lớn (tối đa 512KB).' }, 413) };
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return { ok: false, response: jsonResponse({ ok: false, error: 'Payload quá lớn (tối đa 512KB).' }, 413) };
  }
  if (!text.trim()) {
    return { ok: true, data: {} };
  }
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, response: jsonResponse({ ok: false, error: 'JSON không hợp lệ.' }, 400) };
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    try {
      if (request.method === 'GET' && pathname === '/api/health') {
        await env.DB.prepare('SELECT 1 AS ok').first();
        return jsonResponse({
          ok: true,
          service: 'piano-organ-sync-api',
          database: 'd1',
          timestamp: Date.now(),
        });
      }

      if (request.method === 'POST' && pathname === '/api/sync/create') {
        const parsed = await readJsonBody(request);
        if (!parsed.ok) return parsed.response;

        const bodyObj = (parsed.data && typeof parsed.data === 'object' ? parsed.data : {}) as Record<
          string,
          unknown
        >;
        const snapshot = sanitizeSnapshot(bodyObj.snapshot ?? bodyObj);
        const now = Date.now();

        let syncCode = '';
        for (let attempt = 0; attempt < 5; attempt++) {
          const candidate = generateSyncCode();
          const existing = await env.DB.prepare(
            'SELECT sync_code FROM sync_profiles WHERE sync_code = ?',
          )
            .bind(candidate)
            .first();
          if (!existing) {
            syncCode = candidate;
            break;
          }
        }
        if (!syncCode) {
          return jsonResponse({ ok: false, error: 'Không thể tạo mã đồng bộ, thử lại sau.' }, 500);
        }

        await persistSnapshotToD1(env.DB, syncCode, snapshot, new Set(), new Set(), now);
        console.log(
          JSON.stringify({ event: 'sync_created', syncCode, lessons: snapshot.lessonProgress.length }),
        );
        return jsonResponse({ ok: true, syncCode, updatedAt: now, snapshot }, 201);
      }

      const syncMatch = pathname.match(/^\/api\/sync\/([^/]+)$/);
      if (syncMatch) {
        const syncCode = normalizeSyncCode(syncMatch[1]);
        if (!SYNC_CODE_REGEX.test(syncCode)) {
          return jsonResponse(
            { ok: false, error: 'Mã đồng bộ không đúng định dạng (VD: HOP-ABCD-1234).' },
            400,
          );
        }

        if (request.method === 'GET') {
          const loaded = await loadSnapshotFromD1(env.DB, syncCode);
          if (!loaded) {
            return jsonResponse({ ok: false, error: 'Không tìm thấy mã đồng bộ này.' }, 404);
          }
          return jsonResponse({
            ok: true,
            syncCode,
            updatedAt: loaded.updatedAt,
            snapshot: loaded.snapshot,
          });
        }

        if (request.method === 'POST') {
          const loaded = await loadSnapshotFromD1(env.DB, syncCode);
          if (!loaded) {
            return jsonResponse({ ok: false, error: 'Không tìm thấy mã đồng bộ này.' }, 404);
          }

          const parsed = await readJsonBody(request);
          if (!parsed.ok) return parsed.response;

          const bodyObj = (parsed.data && typeof parsed.data === 'object' ? parsed.data : {}) as Record<
            string,
            unknown
          >;
          const incoming = sanitizeSnapshot(bodyObj.snapshot ?? bodyObj);
          const deletedSrsIds = new Set<string>(
            Array.isArray(bodyObj.deletedSrsIds)
              ? bodyObj.deletedSrsIds.filter((v): v is string => typeof v === 'string')
              : [],
          );
          const deletedProgressionIds = new Set<string>(
            Array.isArray(bodyObj.deletedProgressionIds)
              ? bodyObj.deletedProgressionIds.filter((v): v is string => typeof v === 'string')
              : [],
          );

          const merged = mergeSnapshots(
            loaded.snapshot,
            incoming,
            deletedSrsIds,
            deletedProgressionIds,
          );
          const now = Date.now();
          await persistSnapshotToD1(
            env.DB,
            syncCode,
            merged,
            deletedSrsIds,
            deletedProgressionIds,
            now,
          );

          console.log(
            JSON.stringify({
              event: 'sync_merged',
              syncCode,
              lessons: merged.lessonProgress.length,
              srs: merged.srsCards.length,
              progressions: merged.progressions.length,
            }),
          );
          return jsonResponse({ ok: true, syncCode, updatedAt: now, snapshot: merged });
        }
      }

      return jsonResponse({ ok: false, error: 'Endpoint không tồn tại.' }, 404);
    } catch (err) {
      console.error(
        JSON.stringify({
          event: 'worker_error',
          path: pathname,
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      return jsonResponse({ ok: false, error: 'Lỗi máy chủ đồng bộ D1.' }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
