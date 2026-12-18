import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  InstrumentMode,
  LevelNumber,
  OrganPresetId,
  Progression,
} from '../theory/types';
import { getTodayIsoDate, type SrsCard, type StreakMeta, updateStreak } from './srs';

export type LessonStageId = 'theory' | 'listen' | 'guided' | 'ear' | 'song';

export interface LessonProgressRecord {
  lessonId: string;
  level: LevelNumber;
  completedStages: LessonStageId[];
  bestAccuracy: number;
  completedAt?: number;
  updatedAt: number;
}

export interface QuizResultRecord {
  id?: number;
  type: 'speed-note' | 'ear-training' | 'song-context';
  level: LevelNumber;
  score: number;
  total: number;
  accuracy: number;
  timestamp: number;
}

export interface UserPreferences {
  instrument: InstrumentMode;
  organPreset: OrganPresetId;
  swell: number;
  reverbMix: number;
  rotary: boolean;
  showNoteNames: boolean;
  showKeyHints: boolean;
  keyboardOctaves: 2 | 3;
  latchMode: boolean;
  handMode: 'right' | 'left';
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  instrument: 'piano',
  organPreset: 'ballad-warm',
  swell: 0.78,
  reverbMix: 0.3,
  rotary: true,
  showNoteNames: true,
  showKeyHints: false,
  keyboardOctaves: 3,
  latchMode: false,
  handMode: 'right',
};

interface HopAmDB extends DBSchema {
  lessonProgress: {
    key: string;
    value: LessonProgressRecord;
  };
  srsCards: {
    key: string;
    value: SrsCard;
    indexes: { 'by-dueAt': number };
  };
  progressions: {
    key: string;
    value: Progression;
  };
  quizResults: {
    key: number;
    value: QuizResultRecord;
    indexes: { 'by-timestamp': number };
  };
  meta: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'hop-am-studio-db';
const DB_VERSION = 1;

// Safe in-memory fallback when IndexedDB is unavailable (e.g. private/restricted environments)
const memLessonProgress = new Map<string, LessonProgressRecord>();
const memSrsCards = new Map<string, SrsCard>();
const memProgressions = new Map<string, Progression>();
const memQuizResults: QuizResultRecord[] = [];
const memMeta = new Map<string, unknown>();

let dbPromise: Promise<IDBPDatabase<HopAmDB> | null> | null = null;

async function getDb(): Promise<IDBPDatabase<HopAmDB> | null> {
  if (typeof indexedDB === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB<HopAmDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('lessonProgress')) {
          db.createObjectStore('lessonProgress', { keyPath: 'lessonId' });
        }
        if (!db.objectStoreNames.contains('srsCards')) {
          const store = db.createObjectStore('srsCards', { keyPath: 'chordId' });
          store.createIndex('by-dueAt', 'dueAt');
        }
        if (!db.objectStoreNames.contains('progressions')) {
          db.createObjectStore('progressions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('quizResults')) {
          const store = db.createObjectStore('quizResults', {
            keyPath: 'id',
            autoIncrement: true,
          });
          store.createIndex('by-timestamp', 'timestamp');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
    }).catch(() => null);
  }
  return dbPromise;
}

export async function getAllLessonProgress(): Promise<LessonProgressRecord[]> {
  const db = await getDb();
  if (!db) return [...memLessonProgress.values()];
  return db.getAll('lessonProgress');
}

export async function saveLessonProgress(record: LessonProgressRecord): Promise<void> {
  memLessonProgress.set(record.lessonId, record);
  const db = await getDb();
  if (!db) return;
  await db.put('lessonProgress', record);
}

export async function getAllSrsCards(): Promise<SrsCard[]> {
  const db = await getDb();
  if (!db) return [...memSrsCards.values()];
  return db.getAll('srsCards');
}

export async function getSrsCard(chordId: string): Promise<SrsCard | undefined> {
  const db = await getDb();
  if (!db) return memSrsCards.get(chordId);
  return db.get('srsCards', chordId);
}

export async function saveSrsCard(card: SrsCard): Promise<void> {
  memSrsCards.set(card.chordId, card);
  const db = await getDb();
  if (!db) return;
  await db.put('srsCards', card);
}

export async function deleteSrsCard(chordId: string): Promise<void> {
  memSrsCards.delete(chordId);
  const db = await getDb();
  if (!db) return;
  await db.delete('srsCards', chordId);
}

export async function getAllProgressions(): Promise<Progression[]> {
  const db = await getDb();
  if (!db) return [...memProgressions.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  const list = await db.getAll('progressions');
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveProgression(progression: Progression): Promise<void> {
  memProgressions.set(progression.id, progression);
  const db = await getDb();
  if (!db) return;
  await db.put('progressions', progression);
}

export async function deleteProgression(id: string): Promise<void> {
  memProgressions.delete(id);
  const db = await getDb();
  if (!db) return;
  await db.delete('progressions', id);
}

export async function addQuizResult(result: QuizResultRecord): Promise<void> {
  memQuizResults.push({ ...result, id: memQuizResults.length + 1 });
  const db = await getDb();
  if (!db) return;
  await db.add('quizResults', result);
}

export async function getRecentQuizResults(limit = 20): Promise<QuizResultRecord[]> {
  const db = await getDb();
  if (!db) return [...memQuizResults].slice(-limit).reverse();
  const all = await db.getAllFromIndex('quizResults', 'by-timestamp');
  return all.slice(-limit).reverse();
}

export async function getStreakMeta(): Promise<StreakMeta> {
  const db = await getDb();
  const raw = db ? await db.get('meta', 'streak') : memMeta.get('streak');
  if (raw && typeof raw === 'object') {
    return raw as StreakMeta;
  }
  return { currentStreak: 0, longestStreak: 0, lastPracticeDate: '' };
}

export async function touchPracticeStreak(): Promise<StreakMeta> {
  const current = await getStreakMeta();
  const next = updateStreak(current, getTodayIsoDate());
  memMeta.set('streak', next);
  const db = await getDb();
  if (db) {
    await db.put('meta', next, 'streak');
  }
  return next;
}

export async function getPreferences(): Promise<UserPreferences> {
  const db = await getDb();
  const raw = db ? await db.get('meta', 'preferences') : memMeta.get('preferences');
  if (raw && typeof raw === 'object') {
    return { ...DEFAULT_PREFERENCES, ...(raw as Partial<UserPreferences>) };
  }
  return DEFAULT_PREFERENCES;
}

export async function savePreferences(prefs: UserPreferences): Promise<void> {
  memMeta.set('preferences', prefs);
  const db = await getDb();
  if (!db) return;
  await db.put('meta', prefs, 'preferences');
}
