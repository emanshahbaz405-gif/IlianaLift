-- Exact Prisma Serie Q Panoramic Diamond full-glass landing door.
UPDATE equipment_prices
SET image_url='https://www.prismaitaly.it/Media2/Fotogallery/PORTE_DI_PIANO_SERIEQ_PANORAMIC_DIAMOND/PorteCompletePanoramicDiamond%20%281%29.jpg',
    image_source_url='https://www.prismaitaly.it/en/Products/landing-doors/panoramic/96/serie-q-panoramic',
    image_verified=1,
    image_kind='official'
WHERE id='d-prisma-glass';

INSERT INTO d1_migrations(name) VALUES('0046_add_prisma_glass_door_image.sql');
