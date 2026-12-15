-- Editable equipment catalogue and quotation requests.
CREATE TABLE IF NOT EXISTS equipment_prices (
  id TEXT PRIMARY KEY NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('motor','cabin','door','pushbutton','controller','safety')),
  name_fa TEXT NOT NULL CHECK(length(name_fa) BETWEEN 2 AND 180),
  name_en TEXT NOT NULL CHECK(length(name_en) BETWEEN 2 AND 180),
  detail_fa TEXT NOT NULL DEFAULT '',
  detail_en TEXT NOT NULL DEFAULT '',
  brand TEXT,
  model TEXT,
  price_toman INTEGER CHECK(price_toman IS NULL OR price_toman >= 0),
  show_price INTEGER NOT NULL DEFAULT 0 CHECK(show_price IN (0,1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK(show_price=0 OR price_toman IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_equipment_prices_active_order ON equipment_prices(active,sort_order,category);
CREATE TABLE IF NOT EXISTS equipment_quote_requests (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  customer_note TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewing','quoted','closed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_equipment_quote_requests_created ON equipment_quote_requests(status,created_at DESC);
