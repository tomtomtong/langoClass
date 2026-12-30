-- Playing at home (/host-next/play): which lessons are on the shelf, when one is free, the families that
-- signed in through the parent app, and how far each got (worker/family.js, worker/family-shelf.js).
-- Nothing here holds a parent's email, phone number or password: family_id is a random id the parent app made.

-- The lessons a family sees. open: no sign-in needed; the rest play only in their free times.
CREATE TABLE IF NOT EXISTS family_shelf (
  lesson_id TEXT PRIMARY KEY,
  open INTEGER NOT NULL DEFAULT 0,
  solo INTEGER NOT NULL DEFAULT 0,
  shown INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO family_shelf (lesson_id, open, solo, shown, sort, updated_at) VALUES
  ('christmas-japanese-english', 1, 1, 1, 1, 0),
  ('little-gita-1-courage-to-try', 1, 1, 1, 2, 0),
  ('ielts-adults-01', 1, 1, 1, 3, 0);

CREATE TABLE IF NOT EXISTS family_free_times (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_id TEXT NOT NULL,
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS family_free_times_lesson ON family_free_times (lesson_id, ends_at);

-- A screen waiting for a parent to confirm it in the parent app. Rows live half an hour.
CREATE TABLE IF NOT EXISTS family_sign_ins (
  code TEXT PRIMARY KEY,
  claim_id TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  family_id TEXT,
  name TEXT
);
CREATE INDEX IF NOT EXISTS family_sign_ins_expires ON family_sign_ins (expires_at);

-- A signed-in screen. Only the hash of its cookie is kept.
CREATE TABLE IF NOT EXISTS family_sessions (
  token_hash TEXT PRIMARY KEY,
  family_id TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS family_sessions_expires ON family_sessions (expires_at);

-- scene: the scene of the script the family is on (0 is its first), or -1 when there is nothing to go on with.
CREATE TABLE IF NOT EXISTS family_progress (
  family_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  scene INTEGER NOT NULL DEFAULT -1,
  stars INTEGER NOT NULL DEFAULT 0,
  finished_at INTEGER,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (family_id, lesson_id)
);

-- One row for each lesson a signed-in family starts, for the daily limit.
CREATE TABLE IF NOT EXISTS family_plays (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  family_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  started_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS family_plays_family ON family_plays (family_id, started_at);
