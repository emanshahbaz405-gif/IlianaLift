/*
# Create profiles and elevator projects

Adds the two tables the Iliana Lift app needs: one profile per signed-in user, and the elevator designs each user saves.

1. New Tables
- `profiles`: one row per user. Holds the full name and the verified phone number. `user_id` is the user's own ID and is filled automatically from the session.
- `elevator_projects`: saved elevator designs. Each row has a name, one of seven categories (passenger, freight, hospital, home, car lift, industrial, escalator), and a `specs` object that stores the category-specific measurements.

2. Security
- Row level security is enabled on both tables.
- Only signed-in users can reach these tables, and only their own rows.
- Each action (read, create, update, delete) has its own policy.
- Profiles cannot be deleted from the app. Projects can be deleted by their owner.

3. Notes
- Both tables are created with IF NOT EXISTS, so this migration is safe to re-run.
- Deleting a user from the authentication system removes their profile and projects.
*/

CREATE TABLE IF NOT EXISTS profiles (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
  phone text NOT NULL CHECK (phone ~ '^\+[1-9][0-9]{7,14}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS elevator_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  category text NOT NULL CHECK (category IN ('passenger', 'freight', 'hospital', 'home', 'car_lift', 'industrial', 'escalator')),
  specs jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS elevator_projects_user_id_idx ON elevator_projects (user_id, updated_at DESC);

ALTER TABLE elevator_projects ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON elevator_projects TO authenticated;

DROP POLICY IF EXISTS "select_own_projects" ON elevator_projects;
CREATE POLICY "select_own_projects" ON elevator_projects FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_projects" ON elevator_projects;
CREATE POLICY "insert_own_projects" ON elevator_projects FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_projects" ON elevator_projects;
CREATE POLICY "update_own_projects" ON elevator_projects FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_projects" ON elevator_projects;
CREATE POLICY "delete_own_projects" ON elevator_projects FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
