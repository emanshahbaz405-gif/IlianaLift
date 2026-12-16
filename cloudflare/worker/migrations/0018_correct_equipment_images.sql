-- Replace the single shared hydraulic thumbnail with component-specific examples.
-- Remove generic category placeholders that were incorrectly presented as product imagery.
UPDATE equipment_prices
SET image_url=NULL, image_source_url=NULL, image_verified=0
WHERE image_url IN (
 'https://d91ztqmtx7u1k.cloudfront.net/ClientContent/Images/ExtraLarge/thyssenkrupp-ss-math-finish-el-20240424181608461.jpg',
 'https://product.hstatic.net/200000992397/product/torin_xam_b9c46f19667e49dcbeb8dd5a05d4f4bc_master.png',
 'https://en.azizlift.com/uploads/img/urunler/teleskobik-2-panel-kat-kapisi-1750319998-7iPjs.png',
 'https://s.alicdn.com/@sc04/kf/H76932a2a49cf4b669944a6177e2e540fG.jpg',
 'https://www.nbfkd.com/nbfkd/2025/08/29/image12.jpg',
 'https://www.elevator-component.com/photo/pl217528022-2800kg_p_q_elevator_safety_gear_with_2_5m_s_rated_speed_for_t_8k_t_13k_t_18k_guide_rails.jpg',
 'https://image.made-in-china.com/2f0j00fiKRepUGmQcY/Elevator-Guide-Rail-T-Type-Guide-Rail-Size-T-82-3-B-Elevator-Spare-Parts.jpg',
 'https://image.made-in-china.com/2f0j00WwsqyBVZtjbF/Elevator-Steel-Wire-Rope-8X19S-FC-for-Elevator-Parts.jpg',
 'https://m.turkish.elevators-spareparts.com/photo/pt113753017-iso_cop_lop_push_countactless_braille_elevator_buttons_for_lift_hall_call_1_2_to_4mm_thicknes.jpg',
 'https://aybey.com/app/uploads/2024/04/em-call48..png'
);
-- Distinct, correctly identified hydraulic equipment examples; all are illustrative samples, not exact-brand claims.
UPDATE equipment_prices SET
 image_url='https://image.made-in-china.com/202f0j00VZrqbNoJpAcI/Lift-Elevator-220V-Hydraulic-Power-Pack.webp',
 image_source_url='https://t-hydraulic.en.made-in-china.com/product/LagRjnMJmAct/China-Lift-Elevator-220V-Hydraulic-Power-Pack.html',
 image_verified=1,image_kind='sample'
WHERE id='hyd-power';
UPDATE equipment_prices SET
 image_url='https://sc01.alicdn.com/kf/HTB1qIBTjRDH8KJjSspnq6zNAVXaD/22kw-motor-side-mount-hydraulic-power-pack.jpg',
 image_source_url='https://www.alibaba.com/showroom/elevator-hydraulic-power-unit.html',
 image_verified=1,image_kind='sample'
WHERE id='hyd-pump';
UPDATE equipment_prices SET
 image_url='https://image.made-in-china.com/2f0j00JybocRUqbfkQ/High-Quality-Steel-Wire-Braided-Rubber-Hydraulic-Hose-SAE100-R2-at-DIN-En-853-2sn.webp',
 image_source_url='https://zztianyi.en.made-in-china.com/product/DKGxPVkHYgpC/China-High-Quality-Steel-Wire-Braided-Rubber-Hydraulic-Hose-SAE100-R2-at-DIN-En-853-2sn.html',
 image_verified=1,image_kind='sample'
WHERE id='hyd-hose';
UPDATE equipment_prices SET
 image_url='https://lirp.cdn-website.com/dc3bf002/dms3rep/multi/opt/GMV%2B%287%29-640w.jpg',
 image_source_url='https://www.whitesmithsolutions.com/elevator-product-range/hydraulic-elevators/GMV-Hydraulic-Elevators',
 image_verified=1,image_kind='sample'
WHERE id='hyd-cylinder';
UPDATE equipment_prices SET
 image_url='https://img.directindustry.com/pt/images_di/photo-g/188340-11358862.jpg',
 image_source_url='https://www.directindustry.com/pt/prod/blain-hydraulics-gmbh/product-188340-1865515.html',
 image_verified=1,image_kind='sample'
WHERE id='hyd-valve';
INSERT INTO d1_migrations(name) VALUES('0018_correct_equipment_images.sql');
