# Partner and consultation workflow

## User flows

- Customers keep using the existing email sign-up and login flow.
- Prospective partners use the dedicated `/partnerRegister` in-app route. The API creates a `partner` account and a pending application; it does not create an authenticated session.
- A partner can log in only after an administrator approves the application. Pending and rejected applications receive explicit authentication errors.
- Administrators review applications in the dashboard and assign existing elevator projects with either `view` or `edit` access.
- Partners only see assigned standard elevator projects. The Worker enforces assignment permissions on list, read and update routes; view-only assignments cannot update projects, and partners cannot create or delete projects.
- CAD `engineering_projects` are a separate store and are not covered by this first assignment workflow.
- Consultation requests are public and do not require a customer account. The form verifies the phone by SMS OTP, then posts to the existing consultation endpoint. Requests are stored in D1 and can be reviewed and status-updated by administrators.
- The website exposes persistent bottom navigation for Home, Services & Sales, Design, Partner Login and Client Login.

## API additions

- `POST /api/partners/register`
- `GET /api/admin/partners`
- `POST /api/admin/partners/:userId/status` (`approved` or `rejected`)
- `GET /api/admin/project-assignments`
- `POST /api/admin/projects/:projectId/assignments` (`partnerUserId`, `accessLevel: view|edit`)
- `DELETE /api/admin/projects/:projectId/assignments/:partnerUserId`

Existing consultation endpoints are reused:
- `POST /send-otp`
- `POST /verify-otp`
- `POST /api/consultations`
- `GET /api/admin/consultations`
- `POST /api/admin/consultations/:id/status`

## Database migration

Apply `cloudflare/worker/migrations/0009_partner_workflow.sql` to the production D1 database `ilianalift-app` after the already-applied `0008_project_assignments.sql` migration and before deploying the Worker version that reads these tables.

The migration is additive and creates:
- `partner_applications`
- `project_partner_assignments` (created only if not already present)
- an index for partner application status and creation time
- pending review records for existing users whose role is `partner`

Production D1 was rechecked on 2026-12-14. Its migration ledger contains migrations 0001 through 0008, with `0008_project_assignments.sql` recorded as applied. Neither new partner table exists yet. Do not deploy the updated Worker before migration 0009 is applied and verified.

## Operational prerequisites

The consultation form depends on the SMS OTP integration. The Worker must have these four secrets configured:
- `MELI_USERNAME`
- `MELI_PASSWORD`
- `MELI_BODY_ID`
- `OTP_SECRET`

The active production Worker settings currently expose only `APP_ORIGIN` and the D1 binding; these four SMS secrets were not present in the returned binding list at the time of this review. Do not enable the consultation OTP flow until the secrets are configured and verified. Never commit secret values to the repository.

## Validation and rollout

- TypeScript `npm run typecheck` completed successfully for the current feature head.
- Vite production build completed successfully (1,716 modules transformed).
- Wrangler dry-run completed successfully for both the frontend and API configurations; neither dry-run published a production version.
- The initial feature validation trigger had the wrong repository root and was corrected to `/engineering-app`. It is attached to a separate legacy Worker named `ilianalift`, so Wrangler reports a Worker-name override warning. The actual production build configurations were separately verified against `ilianalift-site` and `ilianalift-api`, both tracking `main` with the correct roots.
- The install step reports 13 dependency audit findings (1 low, 4 moderate, 7 high, 1 critical); the bundle also triggers Vite's large-chunk warning. Review these separately before a broader security/performance hardening release.
- The full automated test suite has not been run.
- Production D1 migration has not been applied, and neither Worker has been deployed with this feature.
- Rollout order: correct/verify the build root and build result; configure SMS secrets; apply and verify migration 0009; merge; deploy API Worker; deploy frontend Worker; perform smoke tests for partner registration/approval/login, client login, project assignment permissions, consultation OTP and admin request management.
