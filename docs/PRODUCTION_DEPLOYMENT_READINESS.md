# IlianaLift — Production deployment readiness

**Audit date:** 2026-12-14  
**Purpose:** prepare a controlled release; this document does not authorize or perform a production migration, secret update, or deployment.

## 1. Live Cloudflare audit

Read-only checks against the connected Cloudflare account confirmed:

- D1 Production database: `ilianalift-app`, bound to Worker `ilianalift-api`.
- Production D1 contains only `users`, `sessions`, `elevator_projects`, and `auth_attempts`. All four tables had zero rows at the audit time.
- Production has no `d1_migrations` table. `users.role`, `elevator_projects.schema_version`, and `elevator_projects.revision` are absent.
- Production does not contain the engineering snapshot, OTP, consultation, or commercial workflow tables.
- D1 Preview contains the engineering snapshot tables and a migration ledger recording only `0001`, `0002`, and `0003`. It does not contain the P0 tables from `0004`–`0007`.
- Worker `ilianalift-api` is deployed, but the active deployment observed was created on 2026-12-11. It is not evidence that the current `main` source (updated after that date) is deployed.
- The read-only Worker Secrets API returned an empty list for `ilianalift-api`; none of the required production secrets (`OTP_SECRET`, `MELI_USERNAME`, `MELI_PASSWORD`, `MELI_BODY_ID`, `ADMIN_BOOTSTRAP_TOKEN`) is currently bound to this Worker.
- The deployed Worker is reachable on its `workers.dev` hostname. No custom domain or route was observed for it.
- The Cloudflare zone for `ilianalift.ir` is active, but the DNS records query returned no stored records. Frontend hosting and public-domain routing are therefore not verified.

**Important:** GitHub source and CI status must not be mistaken for deployed application state.

## 2. Migration inventory and order

The repository's Production config is `cloudflare/worker/wrangler.jsonc`; its D1 binding is `DB` and the database name is `ilianalift-app`. The Preview config is separate: `cloudflare/worker/wrangler.preview.jsonc` points to `ilianalift-preview`.

| Migration | Purpose | Production observation |
|---|---|---|
| `0001_baseline.sql` | Base users, sessions, projects and auth attempts | Equivalent baseline tables exist; no ledger entry |
| `0002_versioned_projects.sql` | Adds `schema_version` and `revision` to elevator projects | Not applied |
| `0003_engineering_project_snapshots.sql` | Engineering project snapshots and chunks | Not applied |
| `0004_role_based_access_control.sql` | Customer/partner/admin role and admin audit log | Not applied |
| `0005_contact_otp.sql` | OTP challenge and send-limit tables | Not applied |
| `0006_consultation_requests.sql` | OTP verification tickets and consultation records/history | Not applied |
| `0007_commercial_workflows.sql` | Price inquiries, quotations, orders, after-sales and audit log | Not applied |

Because Production has no migration ledger, Wrangler will treat the repository migrations as unrecorded. The baseline schema already exists and `0001` uses `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`; nevertheless, compare the complete schema and backup before allowing Wrangler to register and apply the full ordered set. Do not manually insert rows into `d1_migrations` or mark a migration applied without a reviewed reconciliation.

## 3. Controlled operator sequence — only after explicit release approval

Run commands from `cloudflare/worker/` using the project's Wrangler configuration. Do not run these commands during the current preparation phase.

### A. Confirm account and target

```bash
npx wrangler whoami
npx wrangler d1 list
npx wrangler d1 info ilianalift-app
npx wrangler d1 migrations list ilianalift-app --remote
```

Confirm that the selected account, Worker, and database match the Production config. Stop if any identifier differs.

### B. Export and protect a backup

```bash
mkdir -p "$HOME/ilianalift-backups"
npx wrangler d1 export ilianalift-app --remote --output "$HOME/ilianalift-backups/ilianalift-app-pre-0001-0007.sql"
```

Keep the export outside the repository, verify it is non-empty and readable, and retain a separate protected copy. Do not commit customer data or backups to GitHub.

### C. Apply migrations

Only after the backup and schema comparison are accepted:

```bash
npx wrangler d1 migrations apply ilianalift-app --remote
```

Wrangler prompts for confirmation and captures a backup during migration application. Review the exact pending list before confirming. Apply the ordered migrations 0001–0007 as a single controlled release; do not run the Preview config against Production or vice versa.

### D. Verify database state

After migration, verify:

- `d1_migrations` records versions 0001–0007.
- `users.role` exists and preserves any legacy `is_admin=1` accounts as admins.
- `elevator_projects.schema_version` and `revision` exist.
- Engineering snapshot tables, OTP tables, consultation tables, commercial tables and their indexes exist.
- Foreign-key checks pass and the original user/project records remain intact.

### E. Configure secrets and release the Worker

Required Worker secrets in the current source:

- `OTP_SECRET` — at least 32 random characters.
- `MELI_USERNAME`
- `MELI_PASSWORD`
- `MELI_BODY_ID`
- `ADMIN_BOOTSTRAP_TOKEN` — high-entropy, one-time bootstrap secret.

Never put secret values in Git, Wrangler `vars`, browser code, logs, or chat. The Wrangler skill notes that `wrangler secret put` creates and deploys a Worker version; do this only after the database schema is ready and the exact source revision has been approved.

Deploy the Worker from the reviewed commit only after migrations and secret configuration are ready. Confirm the resulting version, bindings, logs, and runtime health.

### F. Bootstrap the first administrator and verify workflows

1. Create the intended administrator's account through the approved signup path.
2. Call `POST /api/admin/bootstrap` with `Authorization: Bearer <ADMIN_BOOTSTRAP_TOKEN>` and the existing account email.
3. Confirm the response and `admin_audit_log`; then remove the bootstrap secret.
4. Send a real OTP to a controlled phone and verify expiry, resend cooldown, attempt limits, one-time ticket use, and phone binding.
5. Test consultation creation, inquiry → quotation → accept/reject → order, and after-sales ownership checks.
6. Verify that customers cannot access other customers' records. Do not grant partner access until project assignment and partner-scoped authorization have been implemented and reviewed.

## 4. P0 readiness matrix

| Area | Source status | Production status | Remaining gate |
|---|---|---|---|
| RBAC | Roles and admin endpoints in current main | Role migration absent; Worker deployment predates current main | Apply 0004, deploy, bootstrap admin, verify authorization |
| OTP + consultation | POST OTP endpoints, rate limits and single-use tickets in source | Tables and provider secrets absent | Apply 0005–0006, configure secrets, real SMS test |
| Commercial | Inquiry, quotation, order and after-sales APIs/UI in source | Tables absent | Apply 0007; validate pricing, terms, audit and ownership |
| Partner access | Role exists | No project assignment / scoped-sharing workflow | Implement assignment model, API and per-project checks before enabling |
| CAD project persistence | Snapshot API and schema in source | Snapshot tables absent in Production | Apply 0002–0003, deploy matching Worker, verify save/reload/revision |
| Public site/API | Worker deployed on workers.dev | No Worker custom domain/route observed; zone has no stored DNS records | Select frontend hosting, configure DNS/TLS and same-site/CORS/cookie policy |
| Main branch | GitHub CI exists | Branch protection is disabled | Owner enables required status checks and PR review rules |

## 5. Stop conditions

Do not proceed with a Production release if:

- The active Cloudflare account or D1 target cannot be confirmed.
- The backup is missing, unreadable, or not stored securely.
- The migration list differs from the reviewed 0001–0007 sequence.
- The Worker source revision does not match the reviewed GitHub commit.
- Any secret is missing, exposed, or belongs to the wrong provider account.
- Frontend domain, DNS, TLS, CORS, or cookie behavior is unresolved.
- Partner project access is exposed without assignment-level authorization.

## 6. Scope and evidence limits

The audit used read-only Cloudflare API/SQL queries and GitHub source inspection. No Production SQL writes, D1 migrations, secret changes, Worker deployment, DNS changes, frontend deployment, or real SMS were performed. The live findings are a snapshot of 2026-12-14 and must be refreshed immediately before release.

Cloudflare command references:
- https://developers.cloudflare.com/workers/wrangler/commands/d1/
- https://developers.cloudflare.com/d1/reference/migrations/
- https://developers.cloudflare.com/d1/cli-commands/


## Live refresh — 2026-12-19

This section supersedes the dated 2026-12-14 live observations above. A fresh read-only inspection of the configured Production D1 database and both deployed Workers found:

- D1 `ilianalift-app` contains the core auth, engineering snapshot, RBAC, OTP, consultation, commercial, pricing, Google OAuth, partner and support-inbox tables.
- `d1_migrations` contains 58 records, including `0057_support_inbox.sql`. The two distinct migration filenames beginning with `0054_` are both recorded; do not rename or reapply them without a separate migration reconciliation.
- The support tables `support_conversations`, `support_messages` and `support_email_logs` exist. Their current row counts are zero.
- The `users` table has the `role`, `google_sub` and `email_verified` columns. The current users table contains five accounts.
- `PRAGMA foreign_key_check` returned no violations.
- Cloudflare's deployed `ilianalift-api` settings show the D1 binding `DB`, Email Sending binding `EMAIL`, Google OAuth secret binding, Turnstile secret binding and owner-ID secret binding.
- Cloudflare's deployed `ilianalift-site` Worker has a Static Assets deployment configuration. Both Workers have active production deployments.
- The latest API and site deployments observed were created on 2026-12-18. This is deployment evidence, but not proof that they match the latest GitHub `main` commit.

The old 2026-12-14 observations are retained as historical audit evidence, not current state. The new GitHub deployment workflow is documented in `docs/PRODUCTION_DEPLOY_AUTOMATION.md`. It performs a D1 preflight and never applies migrations automatically.

Still unverified: authenticated two-account isolation, end-to-end support email delivery and failure handling, Google OAuth round trip against the deployed Worker, and Android inbox behavior. The configured Email Sending binding is present, but only a real application-level send test can establish delivery.


### Migration reconciliation hold

The current repository migration directory contains 58 SQL files. A live comparison found one filename absent from the Production ledger: `0057_native_google_auth_handoff.sql`. Its target table `native_auth_handoffs` and index `idx_native_auth_handoffs_expires_at` do exist in Production, and the table's columns/foreign key match the migration's intended structure. This indicates the schema objects were created without the corresponding ledger entry. Do not manually insert a ledger row or run migration reconciliation until the migration history is reviewed and the owner approves it. The new deployment workflow compares every migration file against the live ledger and intentionally blocks deployment while this discrepancy remains.


The deployment preflight now treats the known `0057_native_google_auth_handoff.sql` exception separately: it verifies the table, expiry index, expected columns and foreign key exist, while leaving the ledger untouched. Any other missing migration blocks deployment. This does not resolve the ledger history; a later controlled migration reconciliation is still recommended.
