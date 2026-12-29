-- Partner access to native CAD engineering projects.
-- Existing commercial elevator-project assignments remain unchanged.
CREATE TABLE IF NOT EXISTS engineering_project_partner_assignments (
  project_id TEXT NOT NULL REFERENCES engineering_projects(id) ON DELETE CASCADE,
  partner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  access_level TEXT NOT NULL DEFAULT 'view' CHECK(access_level IN ('view','edit')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY(project_id,partner_user_id)
);
CREATE INDEX IF NOT EXISTS idx_engineering_project_partner_user
  ON engineering_project_partner_assignments(partner_user_id,created_at DESC);
