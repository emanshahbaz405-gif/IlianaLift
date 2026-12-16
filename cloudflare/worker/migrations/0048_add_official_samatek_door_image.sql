-- Official Samatek central two-panel landing-door product photo.
UPDATE equipment_prices
SET image_url='https://ravankarsematec.com/photos/product/89_1683014761.jpg',
    image_source_url='https://ravankarsematec.com/landing',
    image_verified=1,
    image_kind='official'
WHERE id='d-samatek';

INSERT INTO d1_migrations(name) VALUES('0048_add_official_samatek_door_image.sql');
