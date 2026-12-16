-- Distinct official photo for the separate Prisma fire-rated landing-door catalogue entry.
UPDATE equipment_prices
SET image_url='https://www.prismaitaly.it/Media2/Fotogallery/PORTE_DI_PIANO_SERIE_F1/PortaSerieQ_F1%20%2815%29.jpg',
    image_source_url='https://www.prismaitaly.it/it/Prodotti/porte-di-piano/parafiamma/28/serie-q-parafiamma',
    image_verified=1,
    image_kind='official'
WHERE id='d-land-prisma-fire';

INSERT INTO d1_migrations(name) VALUES('0044_add_second_prisma_fire_door_photo.sql');
