-- Explicit participant membership for durable, multi-party conversation history.
CREATE TABLE IF NOT EXISTS support_conversation_members (
  conversation_id TEXT NOT NULL REFERENCES support_conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL CHECK(member_role IN ('customer','partner')),
  joined_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY(conversation_id,user_id)
);
CREATE INDEX IF NOT EXISTS idx_support_conversation_members_user
  ON support_conversation_members(user_id,conversation_id);
INSERT OR IGNORE INTO support_conversation_members(conversation_id,user_id,member_role)
SELECT c.id,c.user_id,CASE WHEN u.role='partner' THEN 'partner' ELSE 'customer' END
FROM support_conversations c JOIN users u ON u.id=c.user_id;
