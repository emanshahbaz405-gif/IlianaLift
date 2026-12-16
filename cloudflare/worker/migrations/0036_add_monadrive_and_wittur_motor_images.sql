UPDATE equipment_prices SET image_url='https://www.sanjinelevator.com/uploads/202236882/small/monadrive-elevator-traction-machine-mck50055508337975.jpg', image_source_url='https://www.sanjinelevator.com/elevator-traction-machine/monadrive/monadrive-traction-machine-mona200.html', image_verified=1, image_kind='sample' WHERE id='m-monadrive-disc';

UPDATE equipment_prices SET image_url='https://www.sanjinelevator.com/uploads/202236882/monadrive-elevator-traction-machine-mdd48033298590432.jpg', image_source_url='https://www.sanjinelevator.com/elevator-traction-machine/monadrive/monadrive-elevator-traction-machine-mdd480.html', image_verified=1, image_kind='sample' WHERE id='m-monadrive-drum';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/large/WSG-TR_L-2025_02.jpg', image_source_url='https://www.wittur.com/en/elevator-components/lift-machines/wsg-tr.aspx', image_verified=1, image_kind='official' WHERE id='m-wittur-tr';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/large/WSG-TB-K_2026_02.png', image_source_url='https://www.wittur.com/en/elevator-components/lift-machines/wsg-tb.aspx', image_verified=1, image_kind='official' WHERE id='m-wittur-tb';

INSERT INTO d1_migrations(name) VALUES('0036_add_monadrive_and_wittur_motor_images.sql');
