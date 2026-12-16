-- Use the exact Blain KV 1S elevator control-valve product image.
UPDATE equipment_prices
SET image_url='https://img.directindustry.com/images_di/photo-mg/188340-11348367.jpg',
    image_source_url='https://www.directindustry.com/prod/blain-hydraulics-gmbh/product-188340-1865517.html',
    image_verified=1,
    image_kind='sample'
WHERE id='hyd-valve';

-- Do not render a WordPress attachment page as an image for the M73 gearbox.
-- Keep it in the image-review queue until a direct manufacturer image is available.
UPDATE equipment_prices
SET image_url=NULL,
    image_source_url='https://www.montanarigiulio.com/en/product/gearboxes/lift-gearboxes/m73-m73s-m73h-m73b-m73al/',
    image_verified=0
WHERE id='m-mont-m73';

INSERT INTO d1_migrations(name) VALUES('0021_verify_equipment_image_assignments.sql');
