-- Official Aflak Mehr cabin photo for the generic Aflak catalogue entry.
UPDATE equipment_prices
SET image_url='https://cdn.shortpixel.ai/spai/q_lossy%2Bret_img%2Bto_auto/aflakmehr.com/wp-content/uploads/Cabin-1-1.jpg',
    image_source_url='https://aflakmehr.com/%DA%A9%D8%A7%D8%A8%DB%8C%D9%86-%D8%A2%D8%B3%D8%A7%D9%86%D8%B3%D9%88%D8%B1/',
    image_verified=1,
    image_kind='official'
WHERE id='c-aflak';

INSERT INTO d1_migrations(name) VALUES('0041_add_official_aflak_cabin_image.sql');
