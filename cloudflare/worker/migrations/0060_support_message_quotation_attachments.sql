-- Immutable quotation snapshots attached to support messages.
CREATE TABLE IF NOT EXISTS support_message_attachments (
  id TEXT PRIMARY KEY NOT NULL,
  message_id TEXT NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE,
  attachment_type TEXT NOT NULL CHECK(attachment_type IN ('quotation')),
  quotation_id TEXT NOT NULL,
  reference_number TEXT NOT NULL,
  document_date TEXT NOT NULL,
  total_amount REAL NOT NULL CHECK(total_amount>=0),
  currency TEXT NOT NULL CHECK(currency IN ('IRR','USD','EUR')),
  document_status TEXT NOT NULL CHECK(document_status IN ('sent','accepted','rejected','expired','cancelled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(message_id,quotation_id)
);
CREATE INDEX IF NOT EXISTS idx_support_message_attachments_message
  ON support_message_attachments(message_id,created_at);
