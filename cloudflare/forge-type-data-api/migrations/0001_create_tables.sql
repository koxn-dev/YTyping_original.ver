-- FORGE TYPE: isolated user activity and score mirrors.
-- These tables intentionally have no cross-database foreign keys. PostgreSQL remains
-- authoritative for authentication and existing ranking/rule enforcement.

CREATE TABLE IF NOT EXISTS forge_type_daily_activity (
  user_id INTEGER NOT NULL CHECK (user_id > 0),
  date TEXT NOT NULL CHECK (date GLOB '????-??-??'),
  roma_type_count INTEGER NOT NULL DEFAULT 0 CHECK (roma_type_count >= 0),
  kana_type_count INTEGER NOT NULL DEFAULT 0 CHECK (kana_type_count >= 0),
  flick_type_count INTEGER NOT NULL DEFAULT 0 CHECK (flick_type_count >= 0),
  english_type_count INTEGER NOT NULL DEFAULT 0 CHECK (english_type_count >= 0),
  other_type_count INTEGER NOT NULL DEFAULT 0 CHECK (other_type_count >= 0),
  ime_type_count INTEGER NOT NULL DEFAULT 0 CHECK (ime_type_count >= 0),
  total_typing_time REAL NOT NULL DEFAULT 0 CHECK (total_typing_time >= 0),
  max_combo INTEGER NOT NULL DEFAULT 0 CHECK (max_combo >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, date)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS forge_type_best_scores (
  user_id INTEGER NOT NULL CHECK (user_id > 0),
  map_id INTEGER NOT NULL CHECK (map_id > 0),
  source_result_id INTEGER NOT NULL CHECK (source_result_id > 0),
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
  pp REAL NOT NULL DEFAULT 0 CHECK (pp >= 0),
  kpm INTEGER NOT NULL DEFAULT 0 CHECK (kpm >= 0),
  rkpm INTEGER NOT NULL DEFAULT 0 CHECK (rkpm >= 0),
  max_combo INTEGER NOT NULL DEFAULT 0 CHECK (max_combo >= 0),
  miss_count INTEGER NOT NULL DEFAULT 0 CHECK (miss_count >= 0),
  lost_count INTEGER NOT NULL DEFAULT 0 CHECK (lost_count >= 0),
  clear_rate REAL NOT NULL DEFAULT 0 CHECK (clear_rate >= 0 AND clear_rate <= 100),
  input_mode TEXT NOT NULL CHECK (input_mode IN ('roma', 'kana', 'romakana', 'english', 'other')),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, map_id)
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS forge_type_best_scores_map_score_idx
  ON forge_type_best_scores (map_id, score DESC);

CREATE TABLE IF NOT EXISTS forge_type_map_play_counts (
  user_id INTEGER NOT NULL CHECK (user_id > 0),
  map_id INTEGER NOT NULL CHECK (map_id > 0),
  completed_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_count >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, map_id)
) WITHOUT ROWID;
