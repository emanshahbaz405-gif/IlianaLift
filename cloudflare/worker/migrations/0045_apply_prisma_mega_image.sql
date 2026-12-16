-- Apply the verified Prisma Serie MEGA door-suspension image to the correct catalogue row.
UPDATE equipment_prices
SET image_url='https://www.prismaitaly.it/Media2/Fotogallery/SOSPENSIONE_DI_PIANO_SERIE_MEGA/SospSerieMega%20%281%29.jpg',
    image_source_url='https://www.prismaitaly.it/en/Products/landing-doors/standard/79/serie-mega-standard',
    image_verified=1,
    image_kind='sample'
WHERE id='d-prisma-mega';

INSERT INTO d1_migrations(name) VALUES('0045_apply_prisma_mega_image.sql');
