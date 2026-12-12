# Authentication security notes

## Password storage

New accounts use Node.js `crypto.scrypt` through the Cloudflare Workers Node.js compatibility runtime.

- Algorithm: scrypt
- Parameters: `N=16384`, `r=8`, `p=5`
- Working-memory target: 16 MiB
- Salt: 16 cryptographically random bytes per account
- Derived key: 32 bytes (256 bits)
- Stored salt field format: `scrypt$16384$8$5$<32-hex-character-salt>`
- The derived password key is stored separately in `password_hash`; plaintext passwords are never persisted.

The parameters match an OWASP-listed scrypt profile. Runtime compatibility is provided by the Worker's `compatibility_date = "2026-12-10"`, for which Node.js compatibility is enabled by default. The Worker still requires a Preview runtime benchmark for CPU time, memory, and concurrent login/signup behavior before public release.

## Temporary Preview hash migration

The earlier Preview-only `p2c6$` format remains readable so the account already created in Preview can sign in. After a successful login, the Worker replaces that hash with a fresh scrypt salt and derived key.

Unversioned legacy salts from the earlier 310,000-iteration PBKDF2 implementation are not processed by the Worker runtime. Such accounts receive `password_reset_required`. A verified password-reset or migration process must be designed before any Production deployment if those accounts exist. No Production database was inspected or modified for this change.

## Session protections

- Session tokens are generated from 32 random bytes.
- Only a SHA-256 digest of the session token is stored in D1.
- Session cookies are `HttpOnly`, `Secure`, and `SameSite=None`, with a 14-day expiry.
- Login and signup attempts are rate-limited by hashed IP and/or email keys.
- Login compares fixed-length derived keys with Node.js `timingSafeEqual`.
- Requests carrying an Origin header are checked against the configured application origin and same-origin requests.

## Automated coverage

`cloudflare/worker/src/auth.test.js` covers:
- Signup input normalization and scrypt storage.
- Secure session cookie attributes and authenticated `/api/auth/me`.
- Successful login and wrong-password rejection.
- Upgrade from the temporary Preview `p2c6$` format.
- Rejection of unknown legacy hash formats.
- Rejection of unapproved browser origins.
- Deterministic derivation and password separation.

These tests run through both GitHub Actions test workflows. Passing unit/integration tests does not replace a real Worker Preview benchmark or an external security review.
