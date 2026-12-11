-- Adds explicit schema and optimistic-concurrency versions to existing project rows.
-- Existing records are preserved and receive schema_version=1, revision=1.
ALTER TABLE elevator_projects
  ADD COLUMN schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version >= 1);

ALTER TABLE elevator_projects
  ADD COLUMN revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1);
