-- Each "say it with me" go in an autoclass lesson (a scripted role-play line, a read-aloud sentence):
-- the sentence the student was to say, what speech recognition heard, Suntone's 0-100 pronunciation
-- score and its dimension scores. One row per room + round + student: rooms insert with INSERT OR
-- IGNORE, so a retried save never doubles a go. Before this the score lived only in the room's memory
-- and reached the student's own phone report; nothing was kept after the class.
CREATE TABLE IF NOT EXISTS autoclass_practice (
  practice_key TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  class_id TEXT,
  room_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  lesson_title TEXT NOT NULL DEFAULT '',
  sentence TEXT NOT NULL DEFAULT '',
  student_id TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  heard TEXT NOT NULL DEFAULT '',
  score INTEGER,
  detail TEXT,
  practiced_at INTEGER NOT NULL,
  saved_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS autoclass_practice_teacher ON autoclass_practice (teacher_id, practiced_at);
