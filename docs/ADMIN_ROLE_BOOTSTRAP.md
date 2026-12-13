# Initial administrator bootstrap

The active identity store is Cloudflare D1. The role migration adds canonical `customer`, `partner`, and `admin` roles while preserving existing `is_admin=1` accounts as administrators.

## One-time bootstrap

If the D1 database has no administrator, set a high-entropy secret in the Worker environment using the Cloudflare secret store:

```sh
npx wrangler secret put ADMIN_BOOTSTRAP_TOKEN
```

Do not put the token in source control, Wrangler vars, browser code, logs, or issue comments. The value must be at least 32 characters.

After creating the first ordinary user account through the normal signup flow, call the one-time endpoint from a trusted administrative workstation:

```http
POST /api/admin/bootstrap
Authorization: Bearer <ADMIN_BOOTSTRAP_TOKEN>
Content-Type: application/json

{"email":"the-existing-account@example.com"}
```

The endpoint is unavailable unless the secret is configured, promotes only an existing account, and succeeds only while no administrator exists. It cannot create an account or reset a completed bootstrap. The action is recorded in `admin_audit_log`.

After successful bootstrap, remove the Worker secret with the Cloudflare secret-management workflow. Do not deploy the migration or Worker until the current production D1 target and backup/rollback plan have been confirmed.
