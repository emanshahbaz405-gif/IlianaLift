-- Exact Xinda traction machine and the model-specific ZAtop gearless machine.
UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/2f0j00QRWGIPvlqBcp/Elevator-Gearless-Traction-Machine-Lift-Gearless-Elevator-Motor.webp',
    image_source_url='https://nb-xinda.en.made-in-china.com/product/XsGETMOCkWVK/China-Elevator-Gearless-Traction-Machine-Lift-Gearless-Elevator-Motor.html',
    image_verified=1,
    image_kind='sample'
WHERE id='m-xinda';

UPDATE equipment_prices
SET image_url='https://benelifts.com/uploads/files/2024/04/17/7xedSM132B.jpg',
    image_source_url='https://benelifts.com/ziehl-abegg-gearless-traction-machine-sm13221b',
    image_verified=1,
    image_kind='sample'
WHERE id='m-zag-top';

INSERT INTO d1_migrations(name) VALUES('0030_add_xinda_and_correct_zatop_images.sql');
