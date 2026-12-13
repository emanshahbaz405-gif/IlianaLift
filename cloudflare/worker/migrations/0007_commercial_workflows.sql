-- Commercial workflow: price inquiries, quotations, orders and after-sales service.
CREATE TABLE IF NOT EXISTS price_inquiries (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK(category IN ('passenger','freight','hospital','home','car_lift','industrial','escalator')),
  specs_json TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','quoted','closed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_price_inquiries_user_created ON price_inquiries(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_price_inquiries_status_created ON price_inquiries(status,created_at DESC);

CREATE TABLE IF NOT EXISTS quotations (
  id TEXT PRIMARY KEY NOT NULL,
  inquiry_id TEXT NOT NULL REFERENCES price_inquiries(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quote_number TEXT NOT NULL UNIQUE,
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),
  items_json TEXT NOT NULL,
  total_amount REAL NOT NULL CHECK(total_amount>=0),
  currency TEXT NOT NULL CHECK(currency IN ('IRR','USD','EUR')),
  valid_until TEXT,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'sent' CHECK(status IN ('sent','accepted','rejected','expired','cancelled')),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(inquiry_id,revision)
);
CREATE INDEX IF NOT EXISTS idx_quotations_customer_created ON quotations(customer_id,created_at DESC);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY NOT NULL,
  quotation_id TEXT NOT NULL UNIQUE REFERENCES quotations(id),
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL UNIQUE,
  total_amount REAL NOT NULL CHECK(total_amount>=0),
  currency TEXT NOT NULL CHECK(currency IN ('IRR','USD','EUR')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','in_progress','completed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_customer_created ON orders(customer_id,created_at DESC);

CREATE TABLE IF NOT EXISTS after_sales_services (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL REFERENCES elevator_projects(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL CHECK(service_type IN ('maintenance','repair','inspection','modernization','other')),
  description TEXT NOT NULL CHECK(length(description) BETWEEN 5 AND 3000),
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','scheduled','in_progress','completed','closed')),
  scheduled_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_after_sales_customer_created ON after_sales_services(customer_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_after_sales_status_created ON after_sales_services(status,created_at DESC);

CREATE TABLE IF NOT EXISTS business_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_business_audit_entity_created ON business_audit_log(entity_type,entity_id,created_at DESC);
