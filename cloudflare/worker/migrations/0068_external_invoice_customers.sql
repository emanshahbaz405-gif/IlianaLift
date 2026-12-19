-- Allow invoices to be issued to customers who do not have a website account.
-- Preserve existing issued invoices and their customer snapshots.
PRAGMA foreign_keys=OFF;
CREATE TABLE invoices_new (
  id TEXT PRIMARY KEY NOT NULL,
  invoice_number TEXT NOT NULL UNIQUE,
  customer_id TEXT REFERENCES users(id) ON DELETE RESTRICT,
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
INSERT INTO invoices_new (
 id,invoice_number,customer_id,customer_name,customer_phone,customer_email,items_json,
 subtotal,discount_amount,tax_rate,tax_amount,total_amount,amount_paid,currency,
 issue_date,due_date,payment_status,payment_method,notes,created_by,created_at,updated_at
)
SELECT id,invoice_number,customer_id,customer_name,customer_phone,customer_email,items_json,
 subtotal,discount_amount,tax_rate,tax_amount,total_amount,amount_paid,currency,
 issue_date,due_date,payment_status,payment_method,notes,created_by,created_at,updated_at
FROM invoices;
DROP TABLE invoices;
ALTER TABLE invoices_new RENAME TO invoices;
CREATE INDEX IF NOT EXISTS idx_invoices_customer_created ON invoices(customer_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_status_created ON invoices(payment_status,created_at DESC);
PRAGMA foreign_keys=ON;
