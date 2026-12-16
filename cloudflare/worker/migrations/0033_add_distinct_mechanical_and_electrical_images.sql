UPDATE equipment_prices SET image_url='https://www.sanjinelevator.com/uploads/202236882/elevator-full-compensation-chain51099865118.jpg', image_source_url='https://www.sanjinelevator.com/elevator-spare-parts/elevator-compensation-chain/elevator-full-compensation-chain.html', image_verified=1, image_kind='sample' WHERE id='mech-chain';

UPDATE equipment_prices SET image_url='https://www.gallopliftparts.com/images/wp/Blog/counterweight-frame.png', image_source_url='https://www.gallopliftparts.com/blog/why-elevator-counterweight-blocks-are-complex', image_verified=1, image_kind='sample' WHERE id='mech-counterweight';

UPDATE equipment_prices SET image_url='https://www.tiraslift.com/upload/urun/2066/6a3b36ffb85317817fccb17378dc4882.jpg', image_source_url='https://www.tiraslift.com/tr/urunler/detay/saptirma-asansor-kasnagi/2066', image_verified=1, image_kind='sample' WHERE id='mech-idler';

UPDATE equipment_prices SET image_url='https://vibtech.com.br/wp-content/uploads/2021/11/IMG_0581-scaled-1.jpg', image_source_url='https://vibtech.com.br/produto/maquina-de-tracao/', image_verified=1, image_kind='sample' WHERE id='mech-mount';

UPDATE equipment_prices SET image_url='https://www.elevatorequipment.co.uk/images/ww/product-images/SECTION%202/GUIDE%20RAIL%20LUBRICATORS/guide%20rail%20lubricator%201.png', image_source_url='https://www.elevatorequipment.co.uk/car-equipment/guide-shoe-oilers-and-drip-trays/automatic-guide-rail-lubricator-set-516mm', image_verified=1, image_kind='official' WHERE id='mech-oiler';

UPDATE equipment_prices SET image_url='https://www.pfelevatorparts.com/usr/uploads/2026/04/2563483433.png', image_source_url='https://www.pfelevatorparts.com/archives/2745/', image_verified=1, image_kind='sample' WHERE id='mech-sheave';

UPDATE equipment_prices SET image_url='https://image.made-in-china.com/2f0j00UMGVYhmavJfQ/High-Quality-Elevator-Cabin-Parts-Car-Frame.webp', image_source_url='https://novaelevator.en.made-in-china.com/product/nZRAjKCynkft/China-High-Quality-Elevator-Cabin-Parts-Car-Frame.html', image_verified=1, image_kind='sample' WHERE id='mech-yoke';

UPDATE equipment_prices SET image_url='https://s.alicdn.com/%40sc04/kf/H7e4df26f12c04f938eb0950121db0ef1U/Stainless-Steel-Wall-Bumper-Rail-Corridor-Side-Rail-Crash-Rail-Wall-protection-Cleanroom-Elevator-Lift-Stainless-Steel-Handrail.png', image_source_url='https://www.alibaba.com/showroom/stainless-steel-railings-for-corridor.html', image_verified=1, image_kind='sample' WHERE id='acc-protect';

UPDATE equipment_prices SET image_url='https://image.made-in-china.com/2f0j00pHlcmIDRCsoV/Professional-Vvvf-Drives-Elevator-Lifts-Control-Systems-Cabinet-with-High-Quality.webp', image_source_url='https://m.made-in-china.com/product/Professional-Vvvf-Drives-Elevator-Lifts-Control-Systems-Cabinet-with-High-Quality-2048398035.html', image_verified=1, image_kind='sample' WHERE id='ctrl-geared';

UPDATE equipment_prices SET image_url='https://www.betelevator.com/media/resize/800/2000/Listados/maniobras/FOTO%2B8.jpg', image_source_url='https://www.betelevator.com/cuadros-maniobra-elevadores-ascensores/cuadros-de-maniobra-gearless-vvvf/ia212', image_verified=1, image_kind='sample' WHERE id='ctrl-gearless';

UPDATE equipment_prices SET image_url='https://static.ticimax.cloud/cdn-cgi/image/width%3D-%2Cquality%3D99/72974/uploads/urunresimleri/buyuk/6-kutuplu-pako-sartelli-xkoren-marka-a--68b5-.jpg', image_source_url='https://www.toptanasansoryedekparca.com.tr/xkoren-6-kutuplu-pako-sarte-asansor-elektrik-dagitim-panosu', image_verified=1, image_kind='sample' WHERE id='elec-breaker';

INSERT INTO d1_migrations(name) VALUES('0033_add_distinct_mechanical_and_electrical_images.sql');
