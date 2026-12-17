-- Seed the first commercial-use currency feed. A second independent source is still required for automatic acceptance.
INSERT INTO pricing_sources (
 id,provider_name,group_key,adapter_key,endpoint_url,mapping_json,reliability_score,enabled,auto_accept,updated_at
) VALUES (
 'src-nerkhara-currency','نرخ‌آرا','currency_imports','json_api',
 'https://nerkhara.com/api/v1/latest.json',
 '{"itemsPath":"items","itemKeyPath":"id","namePath":"name.fa","pricePath":"price","unitPath":"unit","currencyPath":"unit","publishedAtPath":"updated_utc","includeItemKeys":["usd","usd-bank-cash","eur","gbp","cny","aed","try","jpy","chf","cad","aud","rub","inr","sar","kwd","omr","iqd"]}',
 90,1,1,strftime('%Y-%m-%dT%H:%M:%fZ','now')
) ON CONFLICT(id) DO NOTHING;

INSERT INTO pricing_items(item_key,group_key,name_fa,brand,unit,currency,auto_update_enabled,max_change_percent)
VALUES
 ('usd','currency_imports','دلار آمریکا - بازار آزاد','NerkhAra','IRT','IRT',1,20),
 ('usd-bank-cash','currency_imports','اسکناس دلار در صرافی بانکی','NerkhAra','IRT','IRT',1,20),
 ('eur','currency_imports','یورو','NerkhAra','IRT','IRT',1,20),
 ('gbp','currency_imports','پوند انگلیس','NerkhAra','IRT','IRT',1,20),
 ('cny','currency_imports','یوان چین','NerkhAra','IRT','IRT',1,20),
 ('aed','currency_imports','درهم امارات','NerkhAra','IRT','IRT',1,20),
 ('try','currency_imports','لیر ترکیه','NerkhAra','IRT','IRT',1,20),
 ('jpy','currency_imports','ین ژاپن','NerkhAra','IRT','IRT',1,20),
 ('chf','currency_imports','فرانک سوئیس','NerkhAra','IRT','IRT',1,20),
 ('cad','currency_imports','دلار کانادا','NerkhAra','IRT','IRT',1,20),
 ('aud','currency_imports','دلار استرالیا','NerkhAra','IRT','IRT',1,20),
 ('rub','currency_imports','روبل روسیه','NerkhAra','IRT','IRT',1,20),
 ('inr','currency_imports','روپیه هند','NerkhAra','IRT','IRT',1,20),
 ('sar','currency_imports','ریال عربستان','NerkhAra','IRT','IRT',1,20),
 ('kwd','currency_imports','دینار کویت','NerkhAra','IRT','IRT',1,20),
 ('omr','currency_imports','ریال عمان','NerkhAra','IRT','IRT',1,20),
 ('iqd','currency_imports','دینار عراق','NerkhAra','IRT','IRT',1,20)
ON CONFLICT(item_key) DO NOTHING;

INSERT INTO d1_migrations(name) VALUES('0053_seed_nerkhara_currency_feed.sql');
