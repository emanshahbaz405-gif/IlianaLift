-- Authenticated customer support inbox and durable email delivery history.
CREATE TABLE IF NOT EXISTS support_conversations (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK(length(subject) BETWEEN 3 AND 160),
  category TEXT NOT NULL DEFAULT 'general' CHECK(category IN ('general','sales','technical','service','billing','other')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','waiting_customer','waiting_admin','closed','spam')),
  spam_score INTEGER NOT NULL DEFAULT 0 CHECK(spam_score BETWEEN 0 AND 100),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_support_conversations_user_updated ON support_conversations(user_id,updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_conversations_status_priority ON support_conversations(status,priority,updated_at DESC);

CREATE TABLE IF NOT EXISTS support_messages (
  id TEXT PRIMARY KEY NOT NULL,
  conversation_id TEXT NOT NULL REFERENCES support_conversations(id) ON DELETE CASCADE,
  sender_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  sender_role TEXT NOT NULL CHECK(sender_role IN ('customer','admin')),
  body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 10000),
  email_status TEXT NOT NULL DEFAULT 'not_required' CHECK(email_status IN ('not_required','pending','sent','failed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_support_messages_conversation_created ON support_messages(conversation_id,created_at);

CREATE TABLE IF NOT EXISTS support_email_logs (
  id TEXT PRIMARY KEY NOT NULL,
  message_id TEXT NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE,
  recipient TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('sent','failed')),
  provider_message_id TEXT,
  error_code TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 1,
  attempted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_support_email_logs_message ON support_email_logs(message_id,attempted_at DESC);
