-- Official Behran governor image for the general safety equipment catalogue entry.
UPDATE equipment_prices
SET image_url='https://behranlift.com/site-api/upload/images/2503_cc71e34de496982986db5822f55b7775.png',
    image_source_url='https://behranlift.com/products/detail/governer-of-elevator',
    image_verified=1,
    image_kind='official'
WHERE id='s1';

INSERT INTO d1_migrations(name) VALUES('0034_add_official_behran_governor_image.sql');
