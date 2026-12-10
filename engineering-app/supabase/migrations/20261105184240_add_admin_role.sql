/*
# Add admin role to profiles and admin-accessible project policies

1. Modified Tables
- `profiles`: added `is_admin` boolean column, default false. Only the project owner can be made admin via direct database access (not through the app UI).

2. Security Changes
- `elevator_projects`: admins can now SELECT, UPDATE, DELETE any project (not just their own).
- `profiles`: admins can SELECT any profile.
- `is_admin` column is protected: only service_role can set it. The authenticated role has no UPDATE privilege on that column.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;

REVOKE UPDATE ON profiles FROM authenticated;
GRANT UPDATE (full_name, phone) ON profiles TO authenticated;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_all_profiles_admin" ON profiles;
CREATE POLICY "select_all_profiles_admin" ON profiles FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.is_admin = true)
  );

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_projects" ON elevator_projects;
CREATE POLICY "select_own_projects" ON elevator_projects FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.is_admin = true)
  );

DROP POLICY IF EXISTS "insert_own_projects" ON elevator_projects;
CREATE POLICY "insert_own_projects" ON elevator_projects FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_projects" ON elevator_projects;
CREATE POLICY "update_own_projects" ON elevator_projects FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.is_admin = true)
  )
  WITH CHECK (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.is_admin = true)
  );

DROP POLICY IF EXISTS "delete_own_projects" ON elevator_projects;
CREATE POLICY "delete_own_projects" ON elevator_projects FOR DELETE
  TO authenticated USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.is_admin = true)
  );
