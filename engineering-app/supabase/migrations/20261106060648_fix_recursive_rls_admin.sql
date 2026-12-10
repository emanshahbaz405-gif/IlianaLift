/*
# Fix recursive RLS on profiles

The admin SELECT policy on profiles referenced profiles itself in a subquery,
causing infinite RLS recursion. Replace it with a SECURITY DEFINER function
that bypasses RLS to check admin status.
*/

CREATE OR REPLACE FUNCTION is_current_user_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE user_id = auth.uid() AND is_admin = true
  );
$$;

REVOKE EXECUTE ON FUNCTION is_current_user_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_current_user_admin() TO authenticated;

-- Replace the recursive admin SELECT policy on profiles
DROP POLICY IF EXISTS "select_all_profiles_admin" ON profiles;
CREATE POLICY "select_all_profiles_admin" ON profiles FOR SELECT
  TO authenticated USING (is_current_user_admin());

-- Replace elevator_projects policies to use the function instead of subquery
DROP POLICY IF EXISTS "select_own_projects" ON elevator_projects;
CREATE POLICY "select_own_projects" ON elevator_projects FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR is_current_user_admin());

DROP POLICY IF EXISTS "update_own_projects" ON elevator_projects;
CREATE POLICY "update_own_projects" ON elevator_projects FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR is_current_user_admin())
  WITH CHECK (auth.uid() = user_id OR is_current_user_admin());

DROP POLICY IF EXISTS "delete_own_projects" ON elevator_projects;
CREATE POLICY "delete_own_projects" ON elevator_projects FOR DELETE
  TO authenticated USING (auth.uid() = user_id OR is_current_user_admin());
