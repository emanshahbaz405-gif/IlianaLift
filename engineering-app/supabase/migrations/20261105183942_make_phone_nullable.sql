/*
# Make phone column nullable in profiles

1. Modified Tables
- `profiles`: the `phone` column is now nullable. Previously it had a NOT NULL + CHECK constraint requiring international format. Since phone is now collected as user metadata (not a verified auth field), it may be empty during signup.

2. Security
- No policy changes. RLS remains enabled and policies are unchanged.
*/

ALTER TABLE profiles ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_phone_check;
