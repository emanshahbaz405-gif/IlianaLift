-- Do not reuse one illustrative photograph for unrelated products or variants.
UPDATE equipment_prices
SET image_url=NULL,image_source_url=NULL,image_verified=0
WHERE image_url IN (
 'https://www.unitedelevators.net/web/image/12408-3d369eca/9R9A0734-Edit-1024x683.webp?access_token=c46c0726-68d6-4175-be6a-92262d9ed2f7',
 'https://www.ramascensori.it/images/battente/battente_semip.jpg',
 'https://behranlift.com/site-api/upload/images/2503_bfe76de27448d511d45d9d4720f61789.png',
 'https://behranlift.com/site-api/upload/images/2503_cc71e34de496982986db5822f55b7775.png'
);
INSERT INTO d1_migrations(name) VALUES('0019_remove_remaining_shared_product_photos.sql');
