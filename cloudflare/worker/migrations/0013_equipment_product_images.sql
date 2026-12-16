ALTER TABLE equipment_prices ADD COLUMN image_url TEXT;
ALTER TABLE equipment_prices ADD COLUMN image_source_url TEXT;
ALTER TABLE equipment_prices ADD COLUMN image_verified INTEGER NOT NULL DEFAULT 0 CHECK(image_verified IN (0,1));
INSERT INTO d1_migrations(name) VALUES('0013_equipment_product_images.sql');
