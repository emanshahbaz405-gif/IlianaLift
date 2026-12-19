-- Link each equipment quote request to its durable support conversation and backfill legacy requests.
-- Use a regular staging table because D1 remote migrations do not support SQLite TEMP tables.
-- Stage identifiers first, create their FK targets, and only then insert the mapping rows.
CREATE TABLE IF NOT EXISTS support_quote_request_conversations (
  quote_request_id TEXT PRIMARY KEY NOT NULL REFERENCES equipment_quote_requests(id) ON DELETE CASCADE,
  conversation_id TEXT NOT NULL UNIQUE REFERENCES support_conversations(id) ON DELETE CASCADE,
  message_id TEXT NOT NULL UNIQUE REFERENCES support_messages(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS _migration_0066_stage (
  quote_request_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  conversation_id TEXT NOT NULL,
  message_id TEXT NOT NULL
);
DELETE FROM _migration_0066_stage;

INSERT INTO _migration_0066_stage(quote_request_id,user_id,conversation_id,message_id)
SELECT q.id,q.user_id,
       COALESCE(
         (SELECT map.conversation_id FROM support_quote_request_conversations map WHERE map.quote_request_id=q.id),
         (SELECT c.id FROM support_conversations c JOIN support_messages m ON m.conversation_id=c.id
          WHERE c.user_id=q.user_id AND m.body LIKE '%' || 'REQ-' || upper(substr(q.id,1,8)) || '%' ORDER BY m.created_at LIMIT 1),
         lower(hex(randomblob(16)))
       ),
       COALESCE(
         (SELECT map.message_id FROM support_quote_request_conversations map WHERE map.quote_request_id=q.id),
         (SELECT m.id FROM support_conversations c JOIN support_messages m ON m.conversation_id=c.id
          WHERE c.user_id=q.user_id AND m.body LIKE '%' || 'REQ-' || upper(substr(q.id,1,8)) || '%' ORDER BY m.created_at LIMIT 1),
         lower(hex(randomblob(16)))
       )
FROM equipment_quote_requests q;

INSERT OR IGNORE INTO support_conversations(id,user_id,subject,category,status,spam_score,created_at,updated_at)
SELECT stage.conversation_id,stage.user_id,'درخواست پیش‌فاکتور تجهیزات','sales','waiting_admin',0,q.created_at,q.created_at
FROM _migration_0066_stage stage
JOIN equipment_quote_requests q ON q.id=stage.quote_request_id
WHERE NOT EXISTS(SELECT 1 FROM support_conversations c WHERE c.id=stage.conversation_id);

INSERT OR IGNORE INTO support_conversation_members(conversation_id,user_id,member_role)
SELECT stage.conversation_id,stage.user_id,CASE WHEN u.role='partner' THEN 'partner' ELSE 'customer' END
FROM _migration_0066_stage stage
JOIN users u ON u.id=stage.user_id;

INSERT OR IGNORE INTO support_messages(id,conversation_id,sender_user_id,sender_role,body,created_at)
SELECT stage.message_id,stage.conversation_id,stage.user_id,'customer',
       'درخواست پیش‌فاکتور تجهیزات ثبت شد.' || char(10) ||
       'شماره پیگیری: REQ-' || upper(substr(q.id,1,8)) || char(10) ||
       'تاریخ ثبت: ' || q.created_at || char(10) || 'اقلام:' || char(10) ||
       COALESCE((SELECT group_concat('• ' || json_extract(item.value,'$.name_fa') || ' × ' || json_extract(item.value,'$.quantity'),char(10))
         FROM json_each(q.items_json) item),'') ||
       CASE WHEN length(q.customer_note)>0 THEN char(10) || 'توضیحات مشتری: ' || q.customer_note ELSE '' END,
       q.created_at
FROM _migration_0066_stage stage
JOIN equipment_quote_requests q ON q.id=stage.quote_request_id
WHERE NOT EXISTS(SELECT 1 FROM support_messages m WHERE m.id=stage.message_id);

INSERT OR IGNORE INTO support_quote_request_conversations(quote_request_id,conversation_id,message_id)
SELECT stage.quote_request_id,stage.conversation_id,stage.message_id
FROM _migration_0066_stage stage
JOIN support_conversations c ON c.id=stage.conversation_id
JOIN support_messages m ON m.id=stage.message_id AND m.conversation_id=stage.conversation_id;

INSERT OR IGNORE INTO support_message_quote_request_attachments(id,message_id,quote_request_id,reference_number,document_date,request_status,customer_note,items_json)
SELECT lower(hex(randomblob(16))),stage.message_id,q.id,'REQ-' || upper(substr(q.id,1,8)),q.created_at,q.status,q.customer_note,q.items_json
FROM _migration_0066_stage stage
JOIN equipment_quote_requests q ON q.id=stage.quote_request_id
JOIN support_messages m ON m.id=stage.message_id AND m.conversation_id=stage.conversation_id;

DROP TABLE _migration_0066_stage;
