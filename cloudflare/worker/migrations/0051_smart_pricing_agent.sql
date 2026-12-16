-- Smart pricing agent: catalog, sources, observations, run history and accepted price history.
ALTER TABLE equipment_prices ADD COLUMN auto_price_item_key TEXT;

CREATE TABLE IF NOT EXISTS pricing_items (
  item_key TEXT PRIMARY KEY NOT NULL,
  group_key TEXT NOT NULL CHECK(group_key IN ('steel','copper_cables','motors_drives','controls_electrical','doors_cabins_rails','currency_imports','labor_service','transport_overhead_profit')),
  name_fa TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  unit TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'IRT' CHECK(currency IN ('IRT','IRR','USD','EUR')),
  accepted_price REAL CHECK(accepted_price IS NULL OR accepted_price >= 0),
  equipment_price_id TEXT REFERENCES equipment_prices(id) ON DELETE SET NULL,
  auto_update_enabled INTEGER NOT NULL DEFAULT 0 CHECK(auto_update_enabled IN (0,1)),
  max_change_percent REAL NOT NULL DEFAULT 20 CHECK(max_change_percent BETWEEN 0 AND 500),
  last_updated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_pricing_items_group ON pricing_items(group_key,auto_update_enabled);

CREATE TABLE IF NOT EXISTS pricing_sources (
  id TEXT PRIMARY KEY NOT NULL,
  provider_name TEXT NOT NULL,
  group_key TEXT NOT NULL CHECK(group_key IN ('steel','copper_cables','motors_drives','controls_electrical','doors_cabins_rails','currency_imports','labor_service','transport_overhead_profit')),
  adapter_key TEXT NOT NULL DEFAULT 'json_api' CHECK(adapter_key IN ('json_api')),
  endpoint_url TEXT NOT NULL,
  mapping_json TEXT NOT NULL,
  reliability_score INTEGER NOT NULL DEFAULT 50 CHECK(reliability_score BETWEEN 0 AND 100),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
  auto_accept INTEGER NOT NULL DEFAULT 0 CHECK(auto_accept IN (0,1)),
  last_checked_at TEXT,
  last_success_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_pricing_sources_enabled ON pricing_sources(enabled,group_key);

CREATE TABLE IF NOT EXISTS pricing_runs (
  id TEXT PRIMARY KEY NOT NULL,
  trigger_type TEXT NOT NULL CHECK(trigger_type IN ('scheduled','manual')),
  status TEXT NOT NULL CHECK(status IN ('running','completed','partial','failed')),
  started_at TEXT NOT NULL,
  completed_at TEXT,
  checked_sources INTEGER NOT NULL DEFAULT 0,
  fetched_count INTEGER NOT NULL DEFAULT 0,
  accepted_count INTEGER NOT NULL DEFAULT 0,
  pending_count INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  summary_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_pricing_runs_started ON pricing_runs(started_at DESC);

CREATE TABLE IF NOT EXISTS pricing_observations (
  id TEXT PRIMARY KEY NOT NULL,
  run_id TEXT NOT NULL REFERENCES pricing_runs(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES pricing_sources(id) ON DELETE CASCADE,
  item_key TEXT NOT NULL,
  item_name TEXT NOT NULL,
  price REAL NOT NULL CHECK(price > 0),
  currency TEXT NOT NULL CHECK(currency IN ('IRT','IRR','USD','EUR')),
  unit TEXT NOT NULL,
  source_published_at TEXT,
  observed_at TEXT NOT NULL,
  source_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected')),
  review_note TEXT,
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_pricing_observations_review ON pricing_observations(status,observed_at DESC);
CREATE INDEX IF NOT EXISTS idx_pricing_observations_run ON pricing_observations(run_id,item_key);

CREATE TABLE IF NOT EXISTS pricing_price_history (
  id TEXT PRIMARY KEY NOT NULL,
  item_key TEXT NOT NULL REFERENCES pricing_items(item_key) ON DELETE CASCADE,
  price REAL NOT NULL,
  currency TEXT NOT NULL,
  unit TEXT NOT NULL,
  source_ids_json TEXT NOT NULL,
  accepted_by TEXT,
  accepted_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_pricing_price_history_item ON pricing_price_history(item_key,accepted_at DESC);

INSERT INTO d1_migrations(name) VALUES('0051_smart_pricing_agent.sql');
