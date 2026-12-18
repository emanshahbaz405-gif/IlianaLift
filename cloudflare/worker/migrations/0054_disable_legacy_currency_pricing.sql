-- Stop the legacy currency feed. Keep observations and historical rows for audit,
-- but prevent future currency collection and automated item updates.
UPDATE pricing_sources
SET enabled=0,auto_accept=0,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='src-nerkhara-currency' OR group_key='currency_imports';

UPDATE pricing_items
SET auto_update_enabled=0,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE group_key='currency_imports';

INSERT INTO d1_migrations(name) VALUES('0054_disable_legacy_currency_pricing.sql');
