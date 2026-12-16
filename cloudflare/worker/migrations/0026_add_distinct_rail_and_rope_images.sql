-- Distinct examples for guide rails, rail brackets and suspension hardware.
UPDATE equipment_prices
SET image_url='https://www.erenmakina.com.tr/upload/images/sayfalar/2020/125-3-takviyeli-asansor-ray-konsollari-44066-8843721181-s.jpg',
    image_source_url='https://www.erenmakina.com.tr/asansor-ray-konsollari/takviyeli-asansor-konsollari',
    image_verified=1,image_kind='sample'
WHERE id='rail-bracket';

UPDATE equipment_prices
SET image_url='https://ecdn6.globalso.com/upload/p/2110/image_other/2025-03/elevator-guide-rail-t70-t75-t89-t90.jpg',
    image_source_url='https://www.nonaelevator.com/elevator-t-shaped-solid-guide-rail-t70-t75-t89-t90-general-elevator-parts/',
    image_verified=1,image_kind='sample'
WHERE id='rail-t70';

UPDATE equipment_prices
SET image_url='https://inrorwxhlijilo5q-static.micyjz.com/cloud/ojBpkKopRlkSrkqjqqjqk/T75-B-Machined-Guide-Rail-for-630kgs-Passenger-Elevator1-800-800.jpg',
    image_source_url='https://www.cnnova-elevator.com/T75-B-Machined-Guide-Rail-for-630kgs-Passenger-Elevator-pd724197088.html',
    image_verified=1,image_kind='sample'
WHERE id='rail-t75';

UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/2f0j00FMwcNuCdzAbk/T89-B-Heavy-Duty-8-Lbs-Elevator-Guide-Rail.webp',
    image_source_url='https://tcxinxing.en.made-in-china.com/product/cMKmJPeAsgkR/China-T89-B-Heavy-Duty-8-Lbs-Elevator-Guide-Rail.html',
    image_verified=1,image_kind='sample'
WHERE id='rail-t89';

UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/202f0j00reEWsdTKhRUj/T90-B-Elevator-Guide-Rail-Machined-Guide-Rail-T-Type-Elevator-Guide-Rail.webp',
    image_source_url='https://tr.made-in-china.com/co_novaelevator/product_T90-B-Elevator-Guide-Rail-Machined-Guide-Rail-T-Type-Elevator-Guide-Rail_rgngorgyg.html',
    image_verified=1,image_kind='sample'
WHERE id='rail-t90';

UPDATE equipment_prices
SET image_url='https://product.hstatic.net/1000088330/product/cap-tai-thang-may-8-1_9679f106c0d64bc8a363e0094278984c_master.jpg',
    image_source_url='https://thangmayacg.vn/products/cap-tai-thang-may-phi-8-cap-thep-phi-8',
    image_verified=1,image_kind='sample'
WHERE id='rope-8';

UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/2f0j00DgBqkALKrocp/10mm-8X19-S-Seale-1370-1770-MPa-Nat-Elevator-Speed-Limit-Steel-Wire-Rope-Cable-ISO4344.webp',
    image_source_url='https://chinasteelwirerope.en.made-in-china.com/product/oJmUjBWYHzhb/China-10mm-8X19-S-Seale-1370-1770-MPa-Nat-Elevator-Speed-Limit-Steel-Wire-Rope-Cable-ISO4344.html',
    image_verified=1,image_kind='sample'
WHERE id='rope-10';

UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/2f0j00ZRGqYETyOibC/12mm-8X19s-FC-Bright-Elevator-Steel-Wire-Rope-Cable-for-Lift-ISO4344.jpg',
    image_source_url='https://chinasteelwirerope.en.made-in-china.com/product/MJiUxNPDaThj/China-12mm-8X19s-FC-Bright-Elevator-Steel-Wire-Rope-Cable-for-Lift-ISO4344.html',
    image_verified=1,image_kind='sample'
WHERE id='rope-12';

UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/2f0j00kNZTUAFrQwbB/Elevator-Rope-Fastening-Socket-Wire-Rope-Thimble.webp',
    image_source_url='https://novaelevator.en.made-in-china.com/product/CBOnphgWyFkK/China-Elevator-Rope-Fastening-Socket-Wire-Rope-Thimble.html',
    image_verified=1,image_kind='sample'
WHERE id='rope-hitch';

INSERT INTO d1_migrations(name) VALUES('0026_add_distinct_rail_and_rope_images.sql');
