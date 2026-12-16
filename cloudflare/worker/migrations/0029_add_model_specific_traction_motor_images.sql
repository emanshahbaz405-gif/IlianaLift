UPDATE equipment_prices SET image_url='https://www.fceu.cz/file/2ub/argano%20geared%20machine%20LEO%20sassi.png?_af=resize-500x500-contain&path=1%2F3692.png', image_source_url='https://www.fceu.cz/prevodovy-stroj-alberto-sassi-leo-4-0kw-1-1-nosn-400kg-1-00m-s-pomer-1-55-tk-700-3x10mm-02620005', image_verified=1, image_kind='sample' WHERE id='m-sassi-leo';

UPDATE equipment_prices SET image_url='https://image.made-in-china.com/365f3j00QMKcWlRBCUoj/Montanari-Mgv25s-Mgv25m-Mgv25ml-Mrl-Permanent-Magnets-Traction-Machine-Gearless-Elevator-Motor.webp', image_source_url='https://m.made-in-china.com/product/Montanari-Mgv25s-Mgv25m-Mgv25ml-Mrl-Permanent-Magnets-Traction-Machine-Gearless-Elevator-Motor-2076573995.html', image_verified=1, image_kind='sample' WHERE id='m-mont-mgv25m';

UPDATE equipment_prices SET image_url='https://www.tiraslift.com/upload/urun/381/9ed447d08d8873880f00dc839f574516.jpg', image_source_url='https://www.tiraslift.com/en/urunler/detay/montanari-m83/381', image_verified=1, image_kind='sample' WHERE id='m-mont-m83';

UPDATE equipment_prices SET image_url='https://gravit.com.tr/upload/montanari_gr_m75s_2.png', image_source_url='https://www.gravit.com.tr/tr/product/Montanari-47', image_verified=1, image_kind='sample' WHERE id='m-mont-m75';

UPDATE equipment_prices SET image_url='https://www.elevator.tr/uploads/products/montanari_gr_m93_15.webp', image_source_url='https://www.elevator.tr/en/product/montanari-m93-geared-elevator-machine-800kg-2-0ms-0299-c1735.html', image_verified=1, image_kind='sample' WHERE id='m-mont-m93';

UPDATE equipment_prices SET image_url='https://ecom.behranlift.com/wp-content/uploads/2023/01/b.11.2.jpg', image_source_url='https://ecom.behranlift.com/product/gearbox-motor-bl280/', image_verified=1, image_kind='official' WHERE id='m-behran-bl280';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/large/WSG-29_2024_002.jpg', image_source_url='https://www.wittur.com/en/elevator-components/lift-machines/wsg-29.aspx', image_verified=1, image_kind='official' WHERE id='m-wittur-29';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/large/WSG-52.jpg', image_source_url='https://www.wittur.com/tr/haberler/haberler/wittur-announces-market-launch-of-its-brand-new-heavy-duty-machine-wsg-52.aspx', image_verified=1, image_kind='official' WHERE id='m-wittur-52';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/large/WSG-MF_2018.jpg', image_source_url='https://www.wittur.com/en/elevator-components/lift-machines/wsg-mf.aspx', image_verified=1, image_kind='official' WHERE id='m-wittur-mf';

UPDATE equipment_prices SET image_url='https://www.wittur.com/adm/Images/contents/large/05_WSG-S0_S1_S2_S3_gb_de_2011_09_30.jpg', image_source_url='https://www.wittur.com/en/news/news-archive/wittur-unveils-a-number-of-innovations-at-interlift-2011/interlift-2011/wsg-s23-eco.aspx', image_verified=1, image_kind='sample' WHERE id='m-wittur-s3';

UPDATE equipment_prices SET image_url='https://www.constructionweekonline.com/cloud/2024/08/19/XeQqlqQm-SM250-1200x900.jpg', image_source_url='https://www.constructionweekonline.com/products-services/ziehl-abeggs-gearless-motors-power-landmark-buildings', image_verified=1, image_kind='sample' WHERE id='m-zag-top';

INSERT INTO d1_migrations(name) VALUES('0029_add_model_specific_traction_motor_images.sql');
