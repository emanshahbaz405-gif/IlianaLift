-- Stable public messaging IDs and opt-in private account discovery.
ALTER TABLE users ADD COLUMN public_id TEXT;
ALTER TABLE users ADD COLUMN is_private INTEGER NOT NULL DEFAULT 0 CHECK(is_private IN (0,1));
UPDATE users SET public_id='IL-'||upper(substr(replace(id,'-',''),1,12)) WHERE public_id IS NULL OR public_id='';
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_public_id_unique ON users(public_id);
