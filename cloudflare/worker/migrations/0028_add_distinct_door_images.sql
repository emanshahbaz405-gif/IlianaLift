UPDATE equipment_prices SET image_url='https://www.bdfujielevator.com/data/watermark/20200810/5f3102c580321.jpg', image_source_url='https://www.bdfujielevator.com/fermator-door-series/fermator-door-china-manufacture.html', image_verified=1, image_kind='sample' WHERE id='d-car-fermat';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/large/Pegasus_porta_di_cabina.jpg', image_source_url='https://www.wittur.com/en/elevator-components/car-doors.aspx', image_verified=1, image_kind='official' WHERE id='d-car-wittur';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/large/C-MOD-K_ECO_4Z%281%29.png', image_source_url='https://www.wittur.com/website/product.aspx?id=3335', image_verified=1, image_kind='official' WHERE id='d-car-sematic';

UPDATE equipment_prices SET image_url='https://ar.azizlift.com/uploads/img/urunler/teleskobik-2-panel-kabin-kapisi-1750319753-yc37X.png', image_source_url='https://ar.azizlift.com/p/elevator-door-group/telescopic-2-panel-cabin-door.html', image_verified=1, image_kind='sample' WHERE id='d-car-tel2';

UPDATE equipment_prices SET image_url='https://elevatorpartshop.com/image/cache/catalog/kapilar/tam-otomatik-kat-kapisi/merih/merih-c-01-700-mm-ral-boyali-kat-kapisi-475x475.jpg', image_source_url='https://elevatorpartshop.com/doors-83-en/merih-c-01-teleskopik-merkezi-2-panel-700-mm-ral-boyali-kat-kapisi-2331-en?limit=100&order=ASC&sort=rating', image_verified=1, image_kind='sample' WHERE id='d-land-auto-center2';

UPDATE equipment_prices SET image_url='https://en.azizlift.com/uploads/img/urunler/teleskobik-2-panel-kat-kapisi-1750319998-7iPjs.png', image_source_url='https://en.azizlift.com/p/elevator-door-group/telescopic-2-panel-landing-door.html', image_verified=1, image_kind='sample' WHERE id='d-land-auto-tel2';

UPDATE equipment_prices SET image_url='https://axe-elevator.com/wp-content/uploads/2024/05/%D9%86%D9%85%D8%A7%DB%8C-%D8%AF%D8%B1%D8%A8-%D8%B7%D8%A8%D9%82%D9%87-%D8%B3%D8%A7%D9%86%D8%AA%D8%B1%D8%A7%D9%84-%D8%B3%D9%84%DA%A9%D9%88%D9%85.jpg', image_source_url='https://axe-elevator.com/product/%D8%AF%D8%B1%D8%A8-%D8%B7%D8%A8%D9%82%D9%87-%D8%B3%D8%A7%D9%86%D8%AA%D8%B1%D8%A7%D9%84-%D8%B3%D9%84%DA%A9%D9%88%D9%85/', image_verified=1, image_kind='sample' WHERE id='d-land-selcom';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/medium/BG_Landing.png', image_source_url='https://www.wittur.com/en/elevator-components/landing-doors/sematic-2000-b-g-landing-door.aspx', image_verified=1, image_kind='official' WHERE id='d-land-sematic';

INSERT INTO d1_migrations(name) VALUES('0028_add_distinct_door_images.sql');
