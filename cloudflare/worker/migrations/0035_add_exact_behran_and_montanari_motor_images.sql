UPDATE equipment_prices SET image_url='https://behranlift.com/site-api/upload/images/2503_bfe76de27448d511d45d9d4720f61789.png', image_source_url='https://behranlift.com/products/detail/gearbox-motor-of-elevator', image_verified=1, image_kind='sample' WHERE id='m-behran-bl240';

UPDATE equipment_prices SET image_url='https://img.interempresas.net/FotosArtProductos/P219329.jpg', image_source_url='https://www.interempresas.net/ascensores-montacargas/FeriaVirtual/Producto-Gearless-Montanari-Group-MGV25L-219329.html', image_verified=1, image_kind='sample' WHERE id='m-mont-mgv25l';

UPDATE equipment_prices SET image_url='https://www.vytahovedily.com/fotocache/bigorig/VD/Montanari%20MGV34.4.jpg', image_source_url='https://www.vytahovedily.com/bezprevodovy-vytahovy-stroj-montanari-mgv344/d-501663/', image_verified=1, image_kind='sample' WHERE id='m-mont-mgv34';

UPDATE equipment_prices SET image_url='https://www.elevatorimagazine.com/wp-content/uploads/2020/01/ew_top_product_montanari_immagini_noabb_tavola-disegno-1_tavola-disegno-1.jpg', image_source_url='https://www.elevatorimagazine.com/en/montanari-mr-gearless-range/', image_verified=1, image_kind='sample' WHERE id='m-mont-mgx53';

INSERT INTO d1_migrations(name) VALUES('0035_add_exact_behran_and_montanari_motor_images.sql');
