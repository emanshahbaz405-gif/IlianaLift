CREATE TABLE IF NOT EXISTS public_message_replies (
  id TEXT PRIMARY KEY NOT NULL,
  message_id TEXT NOT NULL REFERENCES public_messages(id) ON DELETE CASCADE,
  admin_user_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 10000),
  email_status TEXT NOT NULL CHECK(email_status IN ('pending','sent','failed')),
  email_message_id TEXT,
  email_error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_public_message_replies_message_created
  ON public_message_replies(message_id, created_at ASC);
