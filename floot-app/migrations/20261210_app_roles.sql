-- Historical record: this role-enum migration has already been applied to the Floot-managed IlianaLift database.
-- Verify the target schema before replaying in any other environment.
CREATE TYPE app_role AS ENUM ('customer', 'partner', 'admin');
ALTER TABLE users ALTER COLUMN role DROP DEFAULT;
ALTER TABLE users ALTER COLUMN role TYPE app_role
  USING (CASE role::text WHEN 'user' THEN 'customer' ELSE role::text END)::app_role;
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'customer';
DROP TYPE user_role;
