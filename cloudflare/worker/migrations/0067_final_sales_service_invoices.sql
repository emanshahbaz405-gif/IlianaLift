-- Independent final sales and service invoices. Issued line items and totals are immutable.
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY NOT NULL,
  invoice_number TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  customer_name TEXT NOT NULL DEFAULT '',
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_email TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL,
  subtotal REAL NOT NULL CHECK(subtotal>=0),
  discount_amount REAL NOT NULL DEFAULT 0 CHECK(discount_amount>=0),
  tax_rate REAL NOT NULL DEFAULT 0 CHECK(tax_rate>=0 AND tax_rate<=100),
  tax_amount REAL NOT NULL DEFAULT 0 CHECK(tax_amount>=0),
  total_amount REAL NOT NULL CHECK(total_amount>=0),
  amount_paid REAL NOT NULL DEFAULT 0 CHECK(amount_paid>=0),
  currency TEXT NOT NULL CHECK(currency IN ('IRR','USD','EUR')),
  issue_date TEXT NOT NULL,
  due_date TEXT,
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','partial','paid','void')),
  payment_method TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_invoices_customer_created ON invoices(customer_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_status_created ON invoices(payment_status,created_at DESC);
