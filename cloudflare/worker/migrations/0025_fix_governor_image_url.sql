-- Correct the one-way governor image filename to the exact manufacturer/CDN asset.
UPDATE equipment_prices
SET image_url='https://imgix.mburger.cloud/330440/R5R-carter-contatto-antiscarrucolamento-resized.jpg?data=eyJtZWRpYV9pZCI6MzMwNDQwLCJieXRlcyI6ODA5MTEsInByb2plY3RfaWQiOjY5LCJoYXNfaW1naXgiOjF9',
    image_source_url='https://pfb.it/it/prodotto/3260/limitatori-di-velocita/r5-r5r-r5sp-r5s-monodirezionali',
    image_verified=1,
    image_kind='sample'
WHERE id='safe-governor1';

INSERT INTO d1_migrations(name) VALUES('0025_fix_governor_image_url.sql');
