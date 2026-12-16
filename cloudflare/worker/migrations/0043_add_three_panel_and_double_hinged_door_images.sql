UPDATE equipment_prices SET image_url='https://www.mesielevator.com/uploads/2024/09/3-panel-teleskopik-kabin-kapisi-1.png', image_source_url='https://www.mesielevator.com/en/door/3365/3-panel-telescopic-cabin-door', image_verified=1, image_kind='sample' WHERE id='d-car-tel3';

UPDATE equipment_prices SET image_url='https://sukkarlift.com/upload/urunler/_Elevator_Semi_Automatic_Doors_011_h600.jpg', image_source_url='https://sukkarlift.com/elevator-parts-door-group-2-detail', image_verified=1, image_kind='sample' WHERE id='d-land-hinged2';

INSERT INTO d1_migrations(name) VALUES('0043_add_three_panel_and_double_hinged_door_images.sql');
