-- Mark internal quotation anchors so standalone admin-issued quotes do not appear as customer inquiries.
ALTER TABLE price_inquiries ADD COLUMN is_internal INTEGER NOT NULL DEFAULT 0 CHECK(is_internal IN (0,1));
CREATE INDEX IF NOT EXISTS idx_price_inquiries_internal_user_created ON price_inquiries(is_internal,user_id,created_at DESC);
