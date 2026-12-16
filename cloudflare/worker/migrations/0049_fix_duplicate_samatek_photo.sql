-- Keep the generic Samatek row visually distinct from the central two-panel Samatek row.
UPDATE equipment_prices
SET image_url='https://ravankarsematec.com/photos/product/39_1683044912.jpg',
    image_source_url='https://ravankarsematec.com/landing',
    image_verified=1,
    image_kind='official'
WHERE id='d-samatek';

INSERT INTO d1_migrations(name) VALUES('0049_fix_duplicate_samatek_photo.sql');
