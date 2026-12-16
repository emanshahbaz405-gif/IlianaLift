UPDATE equipment_prices SET image_url='https://www.vytahovedily.com/fotocache/mid/VD/Montanari%20MGV25S.jpg', image_source_url='https://www.vytahovedily.com/bezprevodovy-vytahovy-stroj-montanari-mgv25s/d-501638/', image_verified=1, image_kind='sample' WHERE id='m-mont-mgv25s';

UPDATE equipment_prices SET image_url='https://static-data2.manualslib.com/product-images/da7/2466833/montanari-mgv25ml.jpg', image_source_url='https://www.manualslib.com/manual/3890497/Montanari-Mgv25ml.html', image_verified=1, image_kind='sample' WHERE id='m-mont-mgv25ml';

INSERT INTO d1_migrations(name) VALUES('0040_add_montanari_mgv25s_and_mgv25ml_images.sql');
