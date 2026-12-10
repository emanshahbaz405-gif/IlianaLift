-- Applied to the active Floot PostgreSQL database on 2026-12-10.
-- This migration is retained in the canonical repository for reproducibility.
CREATE TYPE elevator_project_category AS ENUM (
  'passenger', 'freight', 'hospital', 'home', 'car_lift', 'industrial', 'escalator'
);

CREATE TABLE engineering_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name varchar(180) NOT NULL,
  category elevator_project_category NOT NULL,
  specs jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT engineering_projects_name_nonempty CHECK (length(trim(name)) > 0),
  CONSTRAINT engineering_projects_specs_object CHECK (jsonb_typeof(specs) = 'object')
);

CREATE INDEX engineering_projects_owner_updated_idx
  ON engineering_projects (owner_user_id, updated_at DESC);
CREATE INDEX engineering_projects_updated_idx
  ON engineering_projects (updated_at DESC);
