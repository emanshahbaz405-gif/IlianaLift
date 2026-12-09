# IlianaLift — Architecture Baseline

## Delivery order
1. Public website foundation and complete Persian/English experience.
2. Backend, relational database, authentication and authorization.
3. Shared parametric CAD domain model, parts library, 2D and 3D views.
4. Versioned engineering calculation engine connected to the CAD model.
5. Commercial workflows: quotations, orders, customer/project management and after-sales service.

## Repository constraints
- Single source repository: `ilianalift-code/IlianaLift`.
- Single development branch: `main`.
- Preserve the original website source file and its brand content.
- No parallel app or branch.
- No build, browser, automated or security tests until the owner authorizes them.
- No production, DNS or domain changes without explicit approval.

## Frontend foundation
- Keep the existing visual identity and Persian content.
- Separate page structure, styles and behavior into maintainable files.
- Keep semantic HTML, responsive layout, keyboard focus visibility and reduced-motion support.
- Persian is RTL; English must be LTR with localized navigation, labels, form validation, metadata and content.
- Avoid claiming real installations, certificates, licenses or performance statistics without evidence.
- The current contact form is an email handoff only, not a server-backed submission.

## Backend platform decision

Supabase is the proposed backend for this project because it provides managed PostgreSQL,
Auth, private object storage and server-side Edge Functions while preserving a relational
data model for CRM, engineering projects and commercial workflows. This is an architecture
decision only; no IlianaLift database or Auth service has been provisioned yet.

A dedicated Supabase project named `IlianaLift` must be confirmed/created before any
schema or Auth configuration is applied. Never reuse the existing connected projects:
- `rxagofyszocccwmaqmma` is already populated with Third Eye research/scanner data.
- `ahrapjjhzydliweovqiy` is the Third Eye Chain project and is currently inactive.

The only listed Supabase organization is `ilianalift-code's Org`. The owner must explicitly
confirm that this organization may host a new dedicated IlianaLift project. Check and disclose
the exact project cost before provisioning; do not assume a free tier.

## Backend target
Recommended logical modules:
- Identity: users, sessions, password recovery, verified contact methods.
- Authorization: role-based access for customer, partner and administrator; deny by default.
- CRM: customer profiles, organizations, contacts and consent/audit history.
- Requests: consultation and quotation requests, status history, attachments and assignment.
- Catalog: product/service definitions and published revisions.
- Projects: project records, milestones, files and authorized participants.
- Audit: append-only security and business event records.

Proposed relational entities:
`users`, `roles`, `user_roles`, `organizations`, `customer_profiles`,
`partner_profiles`, `service_catalog`, `products`, `inquiries`,
`quotes`, `quote_items`, `orders`, `projects`, `project_members`,
`project_files`, `service_cases`, `audit_events`.

### Role and permission model

- **Customer**: manage own contact/profile data; create and view own inquiries; view only
  quotations, orders, project files and service cases explicitly belonging to that customer.
- **Partner**: maintain an approved partner profile; view only inquiries/projects assigned
  to that partner or its authorized organization; upload only permitted project documents.
- **Administrator**: manage catalog, assignments, quotes, orders, project access and
  partner approvals through trusted server-side operations.
- Public registration may create only the customer role. Partner access requires invitation
  or administrator approval. Administrator privileges are never self-assignable.
- Store roles in a protected relational table. Never trust browser state or user-editable
  Auth metadata for authorization. Every table and storage object must enforce ownership,
  organization membership and assignment at the database/API boundary.
- Role changes and privileged actions must be audited and should force session/token refresh
  where claims are used.

Security requirements:
- Server-side authorization on every protected operation.
- Secure password hashing, session rotation/revocation, CSRF protection where applicable,
  rate limits, input validation, upload scanning and private object storage.
- Secrets only in deployment secret storage, never in Git.
- Tenant/organization boundaries enforced in database queries and API policies.
- Audit sensitive role, quote, order and project changes.

## CAD domain
Use one canonical, versioned project model shared by all views:
- Project units and coordinate system are explicit.
- Shaft, pit, overhead, floors, car, doors, guide rails, counterweight and buffers
  are typed entities with stable IDs and parameter constraints.
- Parts library entries include units, dimensions, materials, revision, provenance
  and compatibility constraints.
- 2D plans/sections and 3D geometry are derived views, never independent sources of truth.
- Geometry validation reports invalid bounds, missing constraints and collisions.
- Model edits are transactional and produce a revision/diff.

## Calculation engine
- Pure, deterministic calculation modules consume validated model snapshots.
- Every result records input revision, units, assumptions, formulas/rule version,
  warnings, validity range and calculation timestamp.
- Parameter changes invalidate only dependent results and trigger recalculation.
- Reference cases and qualified engineering review are required before production use.
- No output is represented as construction approval without qualified human sign-off.

## Commercial workflows
Inquiry → qualification → quotation → customer approval → order → project execution
→ handover → maintenance/service case. Each transition is permission-checked and audited.
Customer and partner portals expose only records they are authorized to access.

## Backend provisioning gate

Before provisioning, the owner must confirm the target Supabase organization and accept any
quoted recurring or usage-based cost. Provision a separate project for IlianaLift; do not
connect to either Third Eye project. Keep credentials in deployment secrets. Use only a
publishable key in the browser; service-role/secret keys remain server-side.

The initial implementation sequence is:
1. Dedicated project and region/cost confirmation.
2. Auth settings, profile lifecycle and controlled role assignment.
3. Relational schema, indexes, foreign keys, RLS policies and private storage policies.
4. Server-side inquiry intake, partner assignment and admin workflows.
5. Frontend account screens and integration.
6. Security review and tests only after the owner authorizes testing.

## Current implementation boundary
This document defines the target architecture. The frontend foundation is committed, but no IlianaLift backend project, database schema, authentication, role enforcement, CAD, calculations or commercial workflows have been deployed or verified.
