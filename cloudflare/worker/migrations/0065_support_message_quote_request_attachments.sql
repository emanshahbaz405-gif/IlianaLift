-- Immutable snapshots of customer equipment quote requests attached to support messages.
CREATE TABLE IF NOT EXISTS support_message_quote_request_attachments (
  id TEXT PRIMARY KEY NOT NULL,
  message_id TEXT NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE,
  quote_request_id TEXT NOT NULL REFERENCES equipment_quote_requests(id) ON DELETE CASCADE,
  reference_number TEXT NOT NULL,
  document_date TEXT NOT NULL,
  request_status TEXT NOT NULL,
  customer_note TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(message_id,quote_request_id)
);
CREATE INDEX IF NOT EXISTS idx_support_message_quote_request_message
  ON support_message_quote_request_attachments(message_id,created_at);
