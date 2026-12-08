-- What students said to an autoclass open question (a memory, an opinion, feedback on the class),
-- as text. One row per room + round + student: rooms insert with INSERT OR IGNORE, so a retried
-- save never doubles an answer. The teacher reads them from the autoclass answers page
-- (GET /api/autoclass/answers); only the teacher whose room it was can.
CREATE TABLE IF NOT EXISTS autoclass_answers (
  answer_key TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  class_id TEXT,
  room_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  lesson_title TEXT NOT NULL DEFAULT '',
  question TEXT NOT NULL DEFAULT '',
  student_id TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  answered_at INTEGER NOT NULL,
  saved_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS autoclass_answers_teacher ON autoclass_answers (teacher_id, answered_at);
