-- The autoclass picture library (worker/autoclass-media.js): every picture in the shared lesson
-- media folder, with a one-line description and keywords an AI vision model wrote once, so a
-- teacher (or an AI draft) finds an existing picture before a new one is made.
CREATE TABLE IF NOT EXISTS media_index (
  key TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  size INTEGER,
  description TEXT,
  keywords TEXT,
  source TEXT,
  described_at TEXT,
  describe_error TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS media_index_pending ON media_index (described_at);
