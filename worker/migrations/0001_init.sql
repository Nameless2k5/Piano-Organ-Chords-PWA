CREATE TABLE IF NOT EXISTS sync_profiles (
  sync_code TEXT PRIMARY KEY,
  streak_json TEXT NOT NULL,
  preferences_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  sync_code TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  level INTEGER NOT NULL,
  completed_stages_json TEXT NOT NULL,
  best_accuracy INTEGER NOT NULL DEFAULT 0,
  completed_at INTEGER,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (sync_code, lesson_id)
);

CREATE TABLE IF NOT EXISTS srs_cards (
  sync_code TEXT NOT NULL,
  chord_id TEXT NOT NULL,
  chord_json TEXT NOT NULL,
  ease_factor REAL NOT NULL,
  interval_days INTEGER NOT NULL,
  repetitions INTEGER NOT NULL,
  due_at INTEGER NOT NULL,
  wrong_count INTEGER NOT NULL,
  right_count INTEGER NOT NULL,
  last_reviewed_at INTEGER NOT NULL,
  PRIMARY KEY (sync_code, chord_id)
);

CREATE TABLE IF NOT EXISTS progressions (
  sync_code TEXT NOT NULL,
  id TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (sync_code, id)
);

CREATE TABLE IF NOT EXISTS quiz_results (
  sync_code TEXT NOT NULL,
  client_key TEXT NOT NULL,
  type TEXT NOT NULL,
  level INTEGER NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  accuracy INTEGER NOT NULL,
  timestamp INTEGER NOT NULL,
  PRIMARY KEY (sync_code, client_key)
);

CREATE INDEX IF NOT EXISTS idx_srs_due ON srs_cards(sync_code, due_at);
CREATE INDEX IF NOT EXISTS idx_quiz_ts ON quiz_results(sync_code, timestamp);
