# IlianaLift Cloudflare API

The application API is a Cloudflare Worker backed by the existing EU D1 database.

- Worker: `ilianalift-api`
- Temporary API origin: `https://ilianalift-api.ilia-ghasemipor.workers.dev`
- D1 database: `ilianalift-app`
- D1 binding: `DB`
- D1 database ID: `c0da12db-bd1b-4450-bd76-744b188b891c`

## Authentication

- `POST /api/auth/signup`: create an email/password account and start a session.
- `POST /api/auth/login`: authenticate and rotate into a new session.
- `POST /api/auth/logout`: revoke the current session.
- `GET /api/auth/me`: return the current user and profile.

Passwords are derived with PBKDF2-HMAC-SHA-256 (310,000 iterations) and unique random salts. Session tokens are 256-bit random values; only SHA-256 hashes are stored in D1. The session cookie is HttpOnly, Secure, SameSite=None while the temporary API is on workers.dev. The Worker restricts browser origins to the configured site origin and local Vite development origins.

Login and signup requests are rate-limited using the D1 `auth_attempts` table. Roles are server-controlled; signup cannot set admin privileges.

## Projects

- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:id`
- `PUT /api/projects/:id`
- `DELETE /api/projects/:id`

All project operations are scoped to the authenticated user. JSON specs are stored in D1.

## Frontend configuration

The React app uses `VITE_API_BASE_URL` when supplied, otherwise it uses the temporary workers.dev origin. When `ilianalift.ir` is fully active in Cloudflare DNS, move the API to a same-site custom hostname such as `api.ilianalift.ir` and change the cookie policy back to SameSite=Lax.

## Current limitations

- Email ownership verification is not enabled yet. It requires the sender domain to be active in Cloudflare Email Service; the domain is not yet fully active in Cloudflare DNS.
- Admin bootstrap is intentionally not open to the public. The first signup receives the regular user role; an administrator must be provisioned through a protected account-level operation before admin tools can be used.
- The Worker has been uploaded to Cloudflare, but the main website's custom-domain route is not yet attached.
- No build or automated test has been run as part of this change.
