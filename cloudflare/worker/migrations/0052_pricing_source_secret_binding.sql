ALTER TABLE pricing_sources ADD COLUMN auth_secret_name TEXT;
INSERT INTO d1_migrations(name) VALUES('0052_pricing_source_secret_binding.sql');
