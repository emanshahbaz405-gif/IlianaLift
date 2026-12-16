-- Use the distinct Samatek category image instead of reusing the two-panel telescopic product photo.
UPDATE equipment_prices
SET image_url='https://ravankarsematec.com/photos/product/category/91_1653909774.jpg',
    image_source_url='https://ravankarsematec.com/landing',
    image_verified=1,
    image_kind='official'
WHERE id='d-samatek';

INSERT INTO d1_migrations(name) VALUES('0050_fix_samatek_category_image_duplicate.sql');
