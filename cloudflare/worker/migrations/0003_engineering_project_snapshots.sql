-- Complete, immutable engineering-project snapshots stored as bounded D1 chunks.
-- Every row is scoped to the owning user; no production migration is run by this change.
CREATE TABLE IF NOT EXISTS engineering_projects (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 120),
  equipment_type TEXT NOT NULL CHECK(equipment_type IN ('elevator','escalator')),
  schema_version INTEGER NOT NULL DEFAULT 1 CHECK(schema_version >= 1),
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision >= 1),
  head_snapshot_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_engineering_projects_owner_updated
  ON engineering_projects(user_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS engineering_project_snapshots (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL REFERENCES engineering_projects(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK(revision >= 1),
  parent_revision INTEGER,
  document_sha256 TEXT NOT NULL,
  byte_length INTEGER NOT NULL CHECK(byte_length BETWEEN 1 AND 5242880),
  chunk_count INTEGER NOT NULL CHECK(chunk_count BETWEEN 1 AND 256),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(project_id, revision),
  UNIQUE(project_id, id)
);
CREATE INDEX IF NOT EXISTS idx_engineering_snapshots_owner_project
  ON engineering_project_snapshots(user_id, project_id, revision DESC);
CREATE TABLE IF NOT EXISTS engineering_project_chunks (
  snapshot_id TEXT NOT NULL REFERENCES engineering_project_snapshots(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL CHECK(chunk_index >= 0),
  chunk_sha256 TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(snapshot_id, chunk_index)
);
CREATE INDEX IF NOT EXISTS idx_engineering_chunks_owner_snapshot
  ON engineering_project_chunks(user_id, project_id, snapshot_id, chunk_index);
