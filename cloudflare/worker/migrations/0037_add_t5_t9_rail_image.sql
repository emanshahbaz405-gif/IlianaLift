-- Exact T5/T9 guide-rail profile image for the remaining rail catalogue entry.
UPDATE equipment_prices
SET image_url='https://s.alicdn.com/%40sc04/kf/H5bab17aedefa459f9561c5fe7653bdeci/Our-Factory-Produces-Various-Types-Steel-Elevator-Guide-Rails-for-Villa-Including-T50-T70-T82-T89-T90-T114-T25-T127-T5-T9-T16.png',
    image_source_url='https://www.alibaba.com/showroom/elevator-guide-rail-t9.html',
    image_verified=1,
    image_kind='sample'
WHERE id='rail-t5t9';

INSERT INTO d1_migrations(name) VALUES('0037_add_t5_t9_rail_image.sql');
