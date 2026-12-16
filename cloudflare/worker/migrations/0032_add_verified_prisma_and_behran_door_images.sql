UPDATE equipment_prices SET image_url='https://behranlift.com/site-api/upload/images/2503_3bc844b61ffddd9a020c18c535869f6e.png', image_source_url='https://behranlift.com/products/detail/automatic-doors', image_verified=1, image_kind='official' WHERE id='d-car-behran';

UPDATE equipment_prices SET image_url='https://www.prismaitaly.it/Media2/Fotogallery/OPERATORE_DI_CABINA_SERIE_MACRO/OperatoreSerieMacro%20%285%29.jpg', image_source_url='https://www.prismaitaly.it/en/Products/car-doors/standard/56/serie-macro-standard', image_verified=1, image_kind='official' WHERE id='d-prisma-macro';

UPDATE equipment_prices SET image_url='https://www.prismaitaly.it/Media2/Fotogallery/OPERATORE_DI_CABINA_SERIE_MICRO/OperatoreSerieMicro%20%281%29.jpg', image_source_url='https://www.prismaitaly.it/en/Products/car-doors/standard/52/serie-micro-standard', image_verified=1, image_kind='official' WHERE id='d-prisma-micro';

UPDATE equipment_prices SET image_url='https://www.prismaitaly.it/Media2/Fotogallery/PORTE_DI_PIANO_SERIE_F1/PortaSerieQ_F1%20%284%29.jpg', image_source_url='https://www.prismaitaly.it/it/Prodotti/porte-di-piano/parafiamma/28/serie-q-parafiamma', image_verified=1, image_kind='official' WHERE id='d-prisma-fire';

INSERT INTO d1_migrations(name) VALUES('0032_add_verified_prisma_and_behran_door_images.sql');
