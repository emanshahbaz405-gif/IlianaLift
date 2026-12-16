-- Apply the exact MCG210A product image to its existing catalogue row.
UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/2f0j00bsfiyKlWZrcQ/Passenger-Elevator-Gearless-Traction-Machine-Manufacturer.jpg',
    image_source_url='https://fuji-hitech.en.made-in-china.com/product/aOutlhXGJIcn/China-Passenger-Elevator-Gearless-Traction-Machine-Manufacturer.html',
    image_verified=1,
    image_kind='sample'
WHERE id='m-motordrive-mcg210';

INSERT INTO d1_migrations(name) VALUES('0039_apply_mcg210a_motor_image.sql');
