-- Autoclass tokens (worker/autoclass-tokens.js, docs/autoclass-cms-design.md). One account per
-- teacher: what is left of this month's allowance, and extra tokens an admin granted, which do
-- not expire. Each month the allowance is filled back up to `monthly` (or the default when it is
-- NULL), never added on top. Every change is a ledger row.
CREATE TABLE IF NOT EXISTS token_accounts (
  teacher_id TEXT PRIMARY KEY,
  monthly INTEGER,
  allowance_left INTEGER NOT NULL DEFAULT 0,
  extra INTEGER NOT NULL DEFAULT 0,
  refilled_month TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- kind: refill, render, refund, grant, allowance. amount is + for tokens in, - for tokens out;
-- balance is the account's total after it. ref ties a row to what it was for (a render job id,
-- "refill:2026-12"), and is unique per kind so a refund or a refill is never written twice.
CREATE TABLE IF NOT EXISTS token_ledger (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  at TEXT NOT NULL,
  kind TEXT NOT NULL,
  amount INTEGER NOT NULL,
  balance INTEGER NOT NULL,
  note TEXT,
  ref TEXT,
  by_admin TEXT
);

CREATE INDEX IF NOT EXISTS token_ledger_teacher ON token_ledger (teacher_id, at);
CREATE UNIQUE INDEX IF NOT EXISTS token_ledger_ref ON token_ledger (teacher_id, kind, ref);
