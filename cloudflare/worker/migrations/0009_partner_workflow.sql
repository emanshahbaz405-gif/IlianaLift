-- Partner onboarding, approval workflow and project-level access control.
CREATE TABLE IF NOT EXISTS partner_applications (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name TEXT,
  specialty TEXT NOT NULL CHECK(length(specialty) BETWEEN 2 AND 120),
  experience TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  review_note TEXT,
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_partner_applications_status_created ON partner_applications(status,created_at DESC);

-- Existing accounts with the partner role are not auto-approved; queue them for administrator review.
INSERT INTO partner_applications(user_id,specialty,status)
SELECT id,'General elevator services','pending' FROM users WHERE role='partner'
ON CONFLICT(user_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS project_partner_assignments (
  project_id TEXT NOT NULL REFERENCES elevator_projects(id) ON DELETE CASCADE,
  partner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  access_level TEXT NOT NULL DEFAULT 'view' CHECK(access_level IN ('view','edit')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY(project_id,partner_user_id)
);
CREATE INDEX IF NOT EXISTS idx_project_partner_user ON project_partner_assignments(partner_user_id,created_at DESC);
