-- Lessons for playing at home that are not free: which plan opens them, what they cost, and the families that have
-- them (worker/family-store.js). Coins are only counted here; the parent app keeps the balance and takes them.

-- tier: 'standard' plays with Lango Plus or once it is bought, 'special' only once it is bought.
-- coins: the price, 0 when it is not for sale. A special lesson with no price opens in its free times only.
ALTER TABLE family_shelf ADD COLUMN tier TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE family_shelf ADD COLUMN coins INTEGER NOT NULL DEFAULT 0;
-- A lesson set to "Free times only" before this stays that way until an admin says otherwise.
UPDATE family_shelf SET tier = 'special' WHERE open = 0;

-- A lesson a family has for good, from its coins or as a gift. Ended by a refund or an admin; the row stays as the record.
CREATE TABLE IF NOT EXISTS family_owned (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  family_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('coins', 'gift')),
  purchase_id TEXT UNIQUE,
  coins INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT '',
  given_by TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  ended_at INTEGER,
  ended_by TEXT NOT NULL DEFAULT '',
  end_reason TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS family_owned_once ON family_owned (family_id, lesson_id) WHERE ended_at IS NULL;

-- What the parent app last said about a family: until when it has Lango Plus (0 for none), and its coins.
CREATE TABLE IF NOT EXISTS family_plus (
  family_id TEXT PRIMARY KEY,
  plus_until INTEGER NOT NULL DEFAULT 0,
  coins INTEGER,
  checked_at INTEGER NOT NULL
);
