-- Verified contact requests and admin-managed consultation workflow.
CREATE TABLE IF NOT EXISTS otp_verifications (
  token_hash TEXT PRIMARY KEY NOT NULL,
  phone_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_otp_verifications_expiry ON otp_verifications(expires_at);

CREATE TABLE IF NOT EXISTS consultation_requests (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 2 AND 120),
  phone TEXT NOT NULL,
  phone_hash TEXT NOT NULL,
  email TEXT,
  service_type TEXT NOT NULL CHECK(length(service_type) BETWEEN 2 AND 100),
  message TEXT NOT NULL CHECK(length(message) BETWEEN 5 AND 5000),
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','quoted','closed','spam')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_consultations_status_created ON consultation_requests(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_consultations_phone_hash ON consultation_requests(phone_hash);

CREATE TABLE IF NOT EXISTS consultation_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  consultation_id TEXT NOT NULL REFERENCES consultation_requests(id) ON DELETE CASCADE,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  old_status TEXT NOT NULL,
  new_status TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_consultation_history_request ON consultation_status_history(consultation_id,created_at DESC);
