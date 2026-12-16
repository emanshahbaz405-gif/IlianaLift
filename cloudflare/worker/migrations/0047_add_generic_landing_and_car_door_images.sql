UPDATE equipment_prices SET image_url='https://www.hatemlift.com/uploads/2023/08/1_21.webp', image_source_url='https://www.hatemlift.com/en/product/1530/central-2-panel-landing-doors', image_verified=1, image_kind='sample' WHERE id='d1';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/large/MDS1-car-door.jpg', image_source_url='https://www.wittur.com/website/product_grid.aspx?id=670', image_verified=1, image_kind='sample' WHERE id='d2';

INSERT INTO d1_migrations(name) VALUES('0047_add_generic_landing_and_car_door_images.sql');
