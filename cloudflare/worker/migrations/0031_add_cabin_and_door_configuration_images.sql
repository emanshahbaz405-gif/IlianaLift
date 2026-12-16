UPDATE equipment_prices SET image_url='https://image.made-in-china.com/2f0j00IeDWMBwlrLUK/Doors-Opening-Design-for-Freight-Elevator-Cargo-Lift.webp', image_source_url='https://m.made-in-china.com/product/Doors-Opening-Design-for-Freight-Elevator-Cargo-Lift-1939545061.html', image_verified=1, image_kind='sample' WHERE id='c-freight';

UPDATE equipment_prices SET image_url='https://www.dragonenginnering.com/images/hospital.jpg', image_source_url='https://www.dragonenginnering.com/products/hospital-stretcher-elevators', image_verified=1, image_kind='sample' WHERE id='c-hospital';

UPDATE equipment_prices SET image_url='https://d91ztqmtx7u1k.cloudfront.net/ClientContent/Images/ExtraLarge/thyssenkrupp-ss-math-finish-el-20240424181608461.jpg', image_source_url='https://www.aajjo.com/product/thyssenkrupp-ss-math-finish-elevator-in-gurugram-ss-elevators-india-private-limited', image_verified=1, image_kind='sample' WHERE id='c-stainless';

UPDATE equipment_prices SET image_url='https://www.liftport.com.tr/tema/genel/uploads/urunler/LPC-1513-2.jpg', image_source_url='https://www.liftport.com.tr/urun/lpc-1513-asansor-kabini', image_verified=1, image_kind='sample' WHERE id='c-lux';

UPDATE equipment_prices SET image_url='https://www.schmitt-elevators.com/fileadmin/user_upload/bilder/aufzuege/glaspanorama/zubehoer/tueren/GP_TP-P8-GRT.jpg', image_source_url='https://www.schmitt-elevators.com/products/passenger-lifts/gp-glass-and-panorama-elevators/', image_verified=1, image_kind='sample' WHERE id='c-glass';

UPDATE equipment_prices SET image_url='https://hitecindustrialsolution.com/upload/280226084100center%20four.jpg', image_source_url='https://hitecindustrialsolution.com/product-detail.php?id=392', image_verified=1, image_kind='sample' WHERE id='d-land-auto-center4';

UPDATE equipment_prices SET image_url='https://infinityliftascensores.com/image/cache/catalog/journal3/items/KAPI/T-3P-550x550h.png', image_source_url='https://infinityliftascensores.com/index.php?product_id=442&route=product%2Fproduct', image_verified=1, image_kind='sample' WHERE id='d-land-auto-tel3';

INSERT INTO d1_migrations(name) VALUES('0031_add_cabin_and_door_configuration_images.sql');
