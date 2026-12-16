-- Use the manufacturer product image for the hydraulic elevator power unit.
UPDATE equipment_prices
SET image_url='https://blain.de/wp-content/uploads/2025/06/PU60.png',
    image_source_url='https://blain.de/products/hydraulic-elevator-power-units/',
    image_verified=1,
    image_kind='sample'
WHERE id='hyd-power';

-- The Montanari URL is a WordPress image attachment, not an HTML page;
-- image search confirms it resolves to the official M73 gearbox product image.
UPDATE equipment_prices
SET image_url='https://www.montanarigiulio.com/en/?attachment_id=2440',
    image_source_url='https://www.montanarigiulio.com/en/product/gearboxes/lift-gearboxes/m73-m73s-m73h-m73b-m73al/',
    image_verified=1,
    image_kind='official'
WHERE id='m-mont-m73';

INSERT INTO d1_migrations(name) VALUES('0022_restore_verified_manufacturer_images.sql');
