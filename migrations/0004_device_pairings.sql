-- Signing a TV in with a phone (worker/pairing.js): the TV shows a short code as a QR code, a
-- teacher signed in on a phone confirms it, and the TV, which holds the secret pair id, collects
-- the sign-in once. Rows live ten minutes.
CREATE TABLE IF NOT EXISTS device_pairings (
  code TEXT PRIMARY KEY,
  pair_id TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  teacher_id TEXT,
  user_json TEXT
);

CREATE INDEX IF NOT EXISTS device_pairings_expires ON device_pairings (expires_at);
