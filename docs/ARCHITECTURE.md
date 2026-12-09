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

## Current implementation boundary
This document defines the target architecture. It does not claim that backend,
database, authentication, CAD, calculations or commercial workflows have been implemented.
