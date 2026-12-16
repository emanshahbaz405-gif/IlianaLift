-- Replace the previous pump thumbnail with a gear-pump-only product photograph.
UPDATE equipment_prices
SET image_url='https://s.alicdn.com/@sc04/kf/Acf647dde36714747910242667d95c539o/Kexin-Gear-Pump-HGP-3A-6-High-Pressure-Hydraulic-Gear-Oil-Pump-Iron-Front-and-Rear-Cover-Elevator-Parts.jpg',
    image_source_url='https://www.alibaba.com/showroom/elevator-hydraulic-pump.html',
    image_verified=1,
    image_kind='sample'
WHERE id='hyd-pump';
INSERT INTO d1_migrations(name) VALUES('0020_correct_hydraulic_pump_photo.sql');
