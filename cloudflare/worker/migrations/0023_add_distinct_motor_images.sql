-- Manufacturer / model-specific elevator traction-machine examples.
UPDATE equipment_prices
SET image_url='https://gem-ita.com/wp-content/uploads/2020/10/Argano-Camel175.jpg',
    image_source_url='https://gem-ita.com/en/hw175-elephant-2/',
    image_verified=1,
    image_kind='sample'
WHERE id='m-gem';

UPDATE equipment_prices
SET image_url='https://www.sicoritaly.com/wp-content/uploads/2023/10/SG48_lat-1.jpg',
    image_source_url='https://www.sicoritaly.com/en/gearless-series/gearless-sg-sgs/gearless-sg48/',
    image_verified=1,
    image_kind='official'
WHERE id='m-sicor-gearless';

UPDATE equipment_prices
SET image_url='https://sukkarlift.com/upload/urunler/sicor_geared_elevator_motors_h600.jpg',
    image_source_url='https://sukkarlift.com/elevator-parts-traction-motor-3-detail',
    image_verified=1,
    image_kind='sample'
WHERE id='m-sicor-geared';

INSERT INTO d1_migrations(name) VALUES('0023_add_distinct_motor_images.sql');
