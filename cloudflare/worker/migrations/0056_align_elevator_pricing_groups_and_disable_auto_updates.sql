-- Align existing pricing rows with elevator equipment categories.
-- Keep currency observations/history for audit, but never auto-update equipment prices.
UPDATE pricing_items
SET group_key='doors_cabins_rails',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE equipment_price_id IN (SELECT id FROM equipment_prices WHERE category IN ('door','cabin','rail'));

UPDATE pricing_items
SET group_key='motors_drives',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE equipment_price_id IN (SELECT id FROM equipment_prices WHERE category IN ('motor','mechanical','rope','hydraulic','safety'));

UPDATE pricing_items
SET group_key='controls_electrical',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE equipment_price_id IN (SELECT id FROM equipment_prices WHERE category IN ('controller','electrical','pushbutton','communication'));

UPDATE pricing_items
SET group_key='transport_overhead_profit',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE equipment_price_id IN (SELECT id FROM equipment_prices WHERE category='accessories');

UPDATE pricing_items
SET auto_update_enabled=0,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now');

INSERT INTO d1_migrations(name) VALUES('0056_align_elevator_pricing_groups_and_disable_auto_updates.sql');
