-- Role-based access control for customer, partner and admin accounts.
-- Existing administrator flags are preserved and promoted into the canonical role.
ALTER TABLE users
  ADD COLUMN role TEXT NOT NULL DEFAULT 'customer'
  CHECK(role IN ('customer','partner','admin'));

UPDATE users SET role='admin' WHERE is_admin=1;

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  target_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_target_created
  ON admin_audit_log(target_user_id, created_at DESC);
