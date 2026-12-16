CREATE TABLE IF NOT EXISTS public_messages (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 2 AND 120),
  phone TEXT,
  email TEXT,
  subject TEXT NOT NULL CHECK(length(subject) BETWEEN 3 AND 160),
  message TEXT NOT NULL CHECK(length(message) BETWEEN 5 AND 5000),
  ip_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','read','replied','closed','spam')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK(phone IS NOT NULL OR email IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_public_messages_status_created
  ON public_messages(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_public_messages_created
  ON public_messages(created_at DESC);
