-- Partner access to individual elevator projects, granted by an administrator.
CREATE TABLE IF NOT EXISTS project_assignments (
  project_id TEXT NOT NULL REFERENCES elevator_projects(id) ON DELETE CASCADE,
  partner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (project_id, partner_id)
);
CREATE INDEX IF NOT EXISTS idx_project_assignments_partner
  ON project_assignments(partner_id);
