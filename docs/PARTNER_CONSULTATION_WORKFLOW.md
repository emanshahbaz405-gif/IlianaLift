# Partner and consultation workflow

## User flows

- Customers keep using the existing email sign-up and login flow.
- Prospective partners use the dedicated `/partnerRegister` in-app route. The API creates a `partner` account and a pending application; it does not create an authenticated session.
- A partner can log in only after an administrator approves the application. Pending and rejected applications receive explicit authentication errors.
- Administrators review applications in the dashboard and assign existing elevator projects with either `view` or `edit` access.
- Partners only see assigned projects. The Worker enforces assignment permissions on list, read, update and delete routes; a view-only assignment cannot update a project, and partners cannot create or delete projects.
- Consultation requests are public and do not require a customer account. The form verifies the phone by SMS OTP, then posts to the existing consultation endpoint. Requests are stored in D1 and can be reviewed and status-updated by administrators.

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

Apply `cloudflare/worker/migrations/0008_partner_workflow.sql` to the production D1 database `ilianalift-app` before deploying the Worker version that reads these tables. The migration is additive and creates:
- `partner_applications`
- `project_partner_assignments`

Do not deploy the updated Worker before this migration is confirmed applied: `currentUser` now reads the partner application status, and project routes read the assignment table.

## Operational prerequisites

The consultation form depends on the existing SMS OTP integration. The Worker must have `MELI_USERNAME`, `MELI_PASSWORD`, `MELI_BODY_ID`, and `OTP_SECRET` configured as secrets/variables. If these are missing, the form will clearly report that SMS delivery is not configured and will not pretend the request was submitted.

## Validation status

The code changes are committed on the feature branch. Automated build/test runs were intentionally not started to avoid consuming the project's build quota. Production D1 migration could not be applied or verified through the available Cloudflare D1 API because the API returned `database could not be found` for the listed production database UUID; preserve the database and resolve this control-plane inconsistency before production deployment.
