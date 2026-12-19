# IlianaLift Support Inbox

## Implemented source changes
- Authenticated users can create support conversations and read/reply only when they are listed in `support_conversation_members`; every legacy conversation is backfilled with its original owner as a member.
- Conversation history is a single ordered stream of messages, quotation snapshots, and part snapshots. Membership checks are performed server-side for list, detail, and reply operations; admins/owners retain authorized support access.
- Administrators can list all authenticated support conversations, open full message history, set category/priority/status, and reply.
- Administrator replies are stored before email delivery is attempted. Email result is stored on the message and in `support_email_logs`; failed delivery does not delete or hide the reply.
- Spam status is reversible by an administrator through the conversation settings endpoint.
- The web account page contains the personal inbox component; the same React page is used by the Android WebView app.
- The existing guest/public contact-message inbox remains available separately in the admin panel.

## API
- `GET/POST /api/messages`
- `GET /api/messages/:id`
- `POST /api/messages/:id/replies`
- `GET /api/admin/conversations`
- `GET /api/admin/conversations/:id`
- `POST /api/admin/conversations/:id/replies`
- `POST /api/admin/conversations/:id/settings`

All routes are behind the existing authenticated session middleware. User routes bind every conversation lookup to the authenticated `user.id`; admin routes require an admin/owner role.

## Data
Migration `0057_support_inbox.sql` creates the initial inbox tables. Migrations `0060`–`0062` add quotation/part snapshots and explicit conversation membership.
- `support_conversations`
- `support_messages`
- `support_email_logs`
- `support_message_attachments` and `support_message_part_attachments` store immutable quotation/part snapshots per message.
- `support_conversation_members` defines the users allowed to read and reply in a conversation.

The additive schema is applied through ordered D1 migrations. Migration `0062` backfills every existing conversation owner into the membership table; message bodies and attachment history are preserved.

## Email behavior
The Worker uses the existing Cloudflare Email binding (`env.EMAIL`) and sender `info@ilianalift.ir`. If the binding or recipient is unavailable, the message remains stored with `email_status='failed'` and an error log. A provider acceptance is recorded as `sent`; it is not a guarantee of inbox delivery.

## Important release status
The GitHub source changes are on `main`. Release status is determined by the matching successful Production Deploy workflow and D1 migration-ledger check. Before each release, run migration-ledger reconciliation, syntax/build checks, member/non-member isolation tests, email success/failure tests, spam recovery tests, and an Android WebView smoke test.

## Current limitations / next hardening
- Existing anonymous contact messages stay in the legacy inbox; they are not automatically attached to an account, to avoid linking messages based only on an unverified email address.
- Spam scoring is an initial heuristic, not a trained classifier. It assigns a score and quarantines high-scoring conversations; administrators can restore them.
- Automatic retry scheduling for failed email delivery is not yet implemented; the failure is recorded and visible in the conversation history.
