-- Lango 3.0 wallet rewards (XP and corn) a room grants, one row per room + exercise + run + student
-- (docs/rewards-integration-design.md §5.2). The row is the outbox for the platform API call, the
-- record that tells a redo apart, and the audit trail. Rooms insert with INSERT OR IGNORE, so a
-- retried flush never grants twice.
CREATE TABLE IF NOT EXISTS reward_grants (
  room_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  run INTEGER NOT NULL,
  student_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  exercise_type TEXT NOT NULL,
  rate_group TEXT,
  units REAL NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  corn INTEGER NOT NULL DEFAULT 0,
  is_redo INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  skip_reason TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL,
  applied_at TEXT,
  PRIMARY KEY (room_id, exercise_id, run, student_id)
);

-- A redo is the same teacher + class + exercise + student, already granted in another room.
CREATE INDEX IF NOT EXISTS reward_grants_redo ON reward_grants (teacher_id, class_id, exercise_id, student_id);
-- The outbox: grants still waiting for the platform API.
CREATE INDEX IF NOT EXISTS reward_grants_status ON reward_grants (status, created_at);
