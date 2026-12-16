-- Distinct, component-specific examples for the safety catalogue.
UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/2f0j00EONqpeIykbko/Elevator-Hydraulic-Spring-Inside-and-Outside-Elevator-Oil-Buffer.jpg',
    image_source_url='https://tcxinxing.en.made-in-china.com/product/VGPrgynATYht/China-Elevator-Hydraulic-Spring-Inside-and-Outside-Elevator-Oil-Buffer.html',
    image_verified=1,image_kind='sample'
WHERE id='safe-buffer';

UPDATE equipment_prices
SET image_url='https://img.alicdn.com/imgextra/i2/2529592665/O1CN017se22H1VYcAT4hkbB_%21%212529592665.jpg',
    image_source_url='https://www.oneelevator.com/it/product/elevator-light-curtain-replacement-infrared-elevator-compatible-light-curtain-elevator-accessories-elevator-universal-light-curtain/',
    image_verified=1,image_kind='sample'
WHERE id='safe-curtain';

UPDATE equipment_prices
SET image_url='https://imgix.mburger.cloud/330440/R5R-carter-contatto-antiscarrucolamento-resized.jpg?data=eyJtZWRpYV9pZCI6MzMwNDQwLCJieXRlcyI6ODA5MTEsInByb2plY3RfaWQiOjY5LCJoYXNfaW1naXgiOjF9',
    image_source_url='https://pfb.it/it/prodotto/3260/limitatori-di-velocita/r5-r5r-r5sp-r5s-monodirezionali',
    image_verified=1,image_kind='sample'
WHERE id='safe-governor1';

UPDATE equipment_prices
SET image_url='https://inrorwxhlijilo5q-static.micyjz.com/cloud/onBpkKopRlkSrkoinnjoj/Bi-Directional-Over-Speed-Governor-for-Elevator-Machine-Room3.jpg',
    image_source_url='https://www.cnnova-elevator.com/Bi-Directional-Over-Speed-Governor-for-Elevator-Machine-Room-pd702308088.html',
    image_verified=1,image_kind='sample'
WHERE id='safe-governor2';

UPDATE equipment_prices
SET image_url='https://imgix.mburger.cloud/360987/0023.webp?data=eyJtZWRpYV9pZCI6MzYwOTg3LCJieXRlcyI6MzMzNjQsInByb2plY3RfaWQiOjY5LCJoYXNfaW1naXgiOjF9',
    image_source_url='https://pfb.it/it/prodotto/346728/paracadute-progressivo/paracadute-progressivo-bidirezionale-ascensori-bpx',
    image_verified=1,image_kind='sample'
WHERE id='safe-parachute';

UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/202f0j00EzFeNbnsyOqR/Summit-Split-Type-Rhp-E-Oms-560-Mounting-Under-The-Rope-Hitch-Plate-Rated-Load-1000-3000-5000kg-Elevator-Electronic-Load-Weighing-Device.webp',
    image_source_url='https://m.made-in-china.com/product/Summit-Split-Type-Rhp-E-Oms-560-Mounting-Under-The-Rope-Hitch-Plate-Rated-Load-1000-3000-5000kg-Elevator-Electronic-Load-Weighing-Device-2182544135.html',
    image_verified=1,image_kind='sample'
WHERE id='safe-overload';

UPDATE equipment_prices
SET image_url='https://image.made-in-china.com/202f0j00VYTGHRUEWjzl/Elevator-Spare-Parts-OEM-Limit-Switch-for-Lift.webp',
    image_source_url='https://sh-esunny.en.made-in-china.com/product/VKOERhGdANpz/China-Elevator-Spare-Parts-OEM-Limit-Switch-for-Lift.html',
    image_verified=1,image_kind='sample'
WHERE id='safe-limit';

INSERT INTO d1_migrations(name) VALUES('0024_add_distinct_safety_images.sql');
