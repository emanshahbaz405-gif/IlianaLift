-- Distinguish exact manufacturer imagery from illustrative real-world sample photos.
ALTER TABLE equipment_prices ADD COLUMN image_kind TEXT NOT NULL DEFAULT 'official' CHECK(image_kind IN ('official','sample'));
INSERT INTO d1_migrations(name) VALUES('0016_equipment_image_kind.sql');
-- Preserve existing manufacturer/model images as official references.
UPDATE equipment_prices SET image_kind='official' WHERE image_url IS NOT NULL AND image_verified=1;
-- For remaining active items, use a real photographed example from the same equipment family.
UPDATE equipment_prices
SET image_url=CASE
 WHEN category='motor' AND (name_fa LIKE '%گیربکسی%' OR model LIKE '%geared%' OR detail_fa LIKE '%گیربکس%') THEN 'https://www.unitedelevators.net/web/image/12408-3d369eca/9R9A0734-Edit-1024x683.webp?access_token=c46c0726-68d6-4175-be6a-92262d9ed2f7'
 WHEN category='motor' THEN 'https://product.hstatic.net/200000992397/product/torin_xam_b9c46f19667e49dcbeb8dd5a05d4f4bc_master.png'
 WHEN category='door' AND (name_fa LIKE '%لولایی%' OR name_fa LIKE '%نیمه‌اتوماتیک%') THEN 'https://www.ramascensori.it/images/battente/battente_semip.jpg'
 WHEN category='door' AND name_fa LIKE '%اپراتور%' THEN 'https://image.made-in-china.com/202f0j00QjHUPSIdZDcv/Selcom-Type-Elevator-Landing-Door-Machine.webp'
 WHEN category='door' THEN 'https://en.azizlift.com/uploads/img/urunler/teleskobik-2-panel-kat-kapisi-1750319998-7iPjs.png'
 WHEN category='cabin' OR category='accessories' THEN 'https://d91ztqmtx7u1k.cloudfront.net/ClientContent/Images/ExtraLarge/thyssenkrupp-ss-math-finish-el-20240424181608461.jpg'
 WHEN category='communication' THEN 'https://aybey.com/app/uploads/2024/04/em-call48..png'
 WHEN category='controller' OR category='electrical' THEN 'https://s.alicdn.com/@sc04/kf/H76932a2a49cf4b669944a6177e2e540fG.jpg'
 WHEN category='pushbutton' THEN 'https://m.turkish.elevators-spareparts.com/photo/pt113753017-iso_cop_lop_push_countactless_braille_elevator_buttons_for_lift_hall_call_1_2_to_4mm_thicknes.jpg'
 WHEN category='safety' THEN 'https://www.elevator-component.com/photo/pl217528022-2800kg_p_q_elevator_safety_gear_with_2_5m_s_rated_speed_for_t_8k_t_13k_t_18k_guide_rails.jpg'
 WHEN category='rail' THEN 'https://image.made-in-china.com/2f0j00fiKRepUGmQcY/Elevator-Guide-Rail-T-Type-Guide-Rail-Size-T-82-3-B-Elevator-Spare-Parts.jpg'
 WHEN category='rope' THEN 'https://image.made-in-china.com/2f0j00WwsqyBVZtjbF/Elevator-Steel-Wire-Rope-8X19S-FC-for-Elevator-Parts.jpg'
 WHEN category='mechanical' AND (id LIKE '%buffer%' OR name_fa LIKE '%ضربه‌گیر%') THEN 'https://www.elevatorequipment.co.uk/images/ww/product-images/SECTION%202/OLEO%20OIL%20BUFFERS/LB%201.png'
 WHEN category='mechanical' THEN 'https://www.nbfkd.com/nbfkd/2025/08/29/image12.jpg'
 WHEN category='hydraulic' THEN 'https://image.made-in-china.com/202f0j00sCMcbeHPhQzR/4-HP-Small-Hydraulic-Power-Pack-Elevator-Hydraulic-Power-Pack.webp'
 ELSE NULL END,
 image_source_url=CASE
 WHEN category='motor' AND (name_fa LIKE '%گیربکسی%' OR model LIKE '%geared%' OR detail_fa LIKE '%گیربکس%') THEN 'https://www.unitedelevators.net/blog/our-blog-1/geared-vs-gearless-elevator-machines-3'
 WHEN category='motor' THEN 'https://fujikoreaelv.com/products/fuji-korea'
 WHEN category='door' AND (name_fa LIKE '%لولایی%' OR name_fa LIKE '%نیمه‌اتوماتیک%') THEN 'https://www.ramascensori.it/prodotti/ascensori-e-piattaforme-elevatrici/porte-di-piano/a-battente.html'
 WHEN category='door' AND name_fa LIKE '%اپراتور%' THEN 'https://sh-esunny.en.made-in-china.com/product/cylJSAXCLHWe/China-Selcom-Type-Elevator-Landing-Door-Machine.html'
 WHEN category='door' THEN 'https://en.azizlift.com/p/elevator-door-group/telescopic-2-panel-landing-door.html'
 WHEN category='cabin' OR category='accessories' THEN 'https://www.aajjo.com/product/thyssenkrupp-ss-math-finish-elevator-in-gurugram-ss-elevators-india-private-limited'
 WHEN category='communication' THEN 'https://aybey.com/products/em-call48-cift-yonlu-haberlesme'
 WHEN category='controller' OR category='electrical' THEN 'https://www.nova-elevator.com/shop/factory-export-main-mother-board-monarch-nice-3000-elevator-controller'
 WHEN category='pushbutton' THEN 'https://m.turkish.elevators-spareparts.com/sale-30387342-iso-cop-lop-push-countactless-braille-elevator-buttons-for-lift-hall-call-1-2-to-4mm-thicknes.html'
 WHEN category='safety' THEN 'https://www.elevator-component.com/sale-55046758-2800kg-p-q-elevator-safety-gear-with-2-5m-s-rated-speed-for-t-8k-t-13k-t-18k-guide-rails.html'
 WHEN category='rail' THEN 'https://szchengao.en.made-in-china.com/product/lNpnjBwCcdkK/China-Elevator-Guide-Rail-T-Type-Guide-Rail-Size-T-82-3-B-Elevator-Spare-Parts.html'
 WHEN category='rope' THEN 'https://sh-esunny.en.made-in-china.com/product/sClnhvAKfIVH/China-Elevator-Steel-Wire-Rope-8X19S-FC-for-Elevator-Parts.html'
 WHEN category='mechanical' AND (id LIKE '%buffer%' OR name_fa LIKE '%ضربه‌گیر%') THEN 'https://www.elevatorequipment.co.uk/?i=875988'
 WHEN category='mechanical' THEN 'https://www.nbfkd.com/product/guide-shoe/roller-guide-shoe/'
 WHEN category='hydraulic' THEN 'https://dsic-hydraulic.en.made-in-china.com/product/REcYIAvrVyUp/China-4-HP-Small-Hydraulic-Power-Pack-Elevator-Hydraulic-Power-Pack.html'
 ELSE NULL END,
 image_kind='sample', image_verified=1
WHERE active=1 AND (image_url IS NULL OR image_verified=0);
