-- Seed the pricing workspace from the existing verified elevator equipment catalogue.
-- Every item starts with manual pricing only; no automatic price updates are enabled.
INSERT INTO pricing_items(
 item_key,group_key,name_fa,brand,model,unit,currency,accepted_price,
 equipment_price_id,auto_update_enabled,max_change_percent,updated_at
)
SELECT
 id,
 CASE
  WHEN category IN ('door','cabin','rail') THEN 'doors_cabins_rails'
  WHEN category IN ('motor','mechanical','rope','hydraulic','safety') THEN 'motors_drives'
  WHEN category IN ('controller','electrical','pushbutton','communication') THEN 'controls_electrical'
  ELSE 'transport_overhead_profit'
 END,
 name_fa,brand,model,'عدد','IRT',
 CASE WHEN show_price=1 THEN price_toman ELSE NULL END,
 id,0,20,strftime('%Y-%m-%dT%H:%M:%fZ','now')
FROM equipment_prices
WHERE active=1
ON CONFLICT(item_key) DO UPDATE SET
 group_key=excluded.group_key,
 name_fa=excluded.name_fa,
 brand=excluded.brand,
 model=excluded.model,
 equipment_price_id=excluded.equipment_price_id,
 updated_at=excluded.updated_at;

INSERT INTO d1_migrations(name) VALUES('0055_seed_elevator_catalog_pricing_items.sql');
