-- How playing at home is used (worker/family-usage.js): every lesson started, signed in or not, whether it was played
-- to its end, and how much listening and answering the AI did for it. The daily limits count these rows as well.

-- way: what let the family start it, 'open' (free for all), 'free' (a free time), 'owned' or 'plus'; '' before this.
ALTER TABLE family_plays ADD COLUMN way TEXT NOT NULL DEFAULT '';
-- Stays 1 when a deleted family's id is taken off its rows.
ALTER TABLE family_plays ADD COLUMN signed_in INTEGER NOT NULL DEFAULT 1;
-- For limits on people who are not signed in: a hash that changes every day and is wiped two days later.
ALTER TABLE family_plays ADD COLUMN visitor TEXT NOT NULL DEFAULT '';
ALTER TABLE family_plays ADD COLUMN solo INTEGER NOT NULL DEFAULT 0;
ALTER TABLE family_plays ADD COLUMN players INTEGER NOT NULL DEFAULT 0;
-- recordings listened to, and lines written or voiced while playing.
ALTER TABLE family_plays ADD COLUMN recordings INTEGER NOT NULL DEFAULT 0;
ALTER TABLE family_plays ADD COLUMN replies INTEGER NOT NULL DEFAULT 0;
ALTER TABLE family_plays ADD COLUMN finished_at INTEGER;
CREATE INDEX IF NOT EXISTS family_plays_started ON family_plays (started_at);
CREATE INDEX IF NOT EXISTS family_plays_visitor ON family_plays (visitor, started_at) WHERE visitor <> '';

-- When a family first signed in.
CREATE TABLE IF NOT EXISTS family_seen (
  family_id TEXT PRIMARY KEY,
  first_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS family_seen_first ON family_seen (first_at);
INSERT OR IGNORE INTO family_seen (family_id, first_at)
  SELECT family_id, MIN(at) FROM (
    SELECT family_id, created_at AS at FROM family_sessions
    UNION ALL SELECT family_id, started_at FROM family_plays
    UNION ALL SELECT family_id, created_at FROM family_owned
  ) GROUP BY family_id;

-- How often a limit stopped somebody, by Hong Kong day, so that one set too low shows.
CREATE TABLE IF NOT EXISTS family_limit_hits (
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind)
);
