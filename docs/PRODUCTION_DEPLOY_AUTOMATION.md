# IlianaLift Production Deployment Automation

## Workflow

`.github/workflows/deploy-production.yml` deploys the API Worker and the frontend Worker after the `IlianaLift CI` workflow succeeds on `main`. It can also be started manually from the Actions tab on `main`.

The workflow checks out the exact commit that passed CI, compares repository migration files with the live Production D1 ledger, applies pending migrations with Wrangler only when needed, verifies the complete ledger and native Google handoff schema, builds the frontend, then deploys:

1. `cloudflare/worker/wrangler.jsonc` → `ilianalift-api`
2. `engineering-app/wrangler.jsonc` with `engineering-app/dist` → `ilianalift-site`

It does **not** run D1 migrations, change DNS, create secrets, or alter email bindings. A missing D1 prerequisite stops deployment before either Worker is updated.

## Required GitHub configuration

Create a GitHub Actions environment named `production` and add this environment secret:

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token scoped to the IlianaLift account with permission to deploy Workers/scripts and read D1 (Workers Scripts Write and D1 Read). D1 Edit is needed only temporarily when a new migration is pending; after that migration succeeds, remove D1 Edit. The workflow skips Wrangler migration apply when the ledger is already current, so routine deployments need only D1 Read. Do not use the Global API Key.

The account ID and D1 database ID are non-secret resource identifiers already tied to the repository's production Wrangler configuration. The token must never be committed to Git or exposed in workflow logs.

For an additional human approval gate, configure required reviewers on the GitHub `production` environment. GitHub environment protection is configured in repository settings, not by this workflow file.

## Safety and verification limits

- Existing Cloudflare Worker secrets and bindings are managed separately from this workflow. The deploy step does not create missing application secrets.
- The workflow applies only migrations absent from the live ledger through Wrangler; it never edits `d1_migrations` directly. Afterward, preflight checks all repository migration filenames and the native Google handoff schema.
- The workflow's successful deploy is not proof of Google OAuth, email delivery, account isolation, browser behavior, or Android APK behavior. Those require authenticated end-to-end checks.
- Email uses the existing Cloudflare Email Sending binding named `EMAIL`; the workflow does not modify it.
- Frontend build uses the configured API workers.dev base URL until the custom API domain and cookie/CORS behavior are independently verified.

## Rollback

Use Cloudflare Workers & Pages → Worker → Deployments to roll back the relevant Worker to a previous version. A Worker code rollback does not roll back D1 data or migrations.


### Reviewed schema/ledger exception

The live D1 ledger currently lacks `0057_native_google_auth_handoff.sql`, although its table, expiry index, four expected columns and foreign key to `users(id)` are present. The deployment preflight allows this one exception only after checking those exact schema objects. It does not insert a migration-ledger row or run SQL migrations. Any other missing migration stops deployment.
