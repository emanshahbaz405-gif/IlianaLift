-- Immutable elevator-part snapshots attached to support messages.
CREATE TABLE IF NOT EXISTS support_message_part_attachments (
  id TEXT PRIMARY KEY NOT NULL,
  message_id TEXT NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE,
  part_id TEXT NOT NULL,
  part_name TEXT NOT NULL,
  category TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 999),
  specifications_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_support_message_part_attachments_message
  ON support_message_part_attachments(message_id,created_at);
