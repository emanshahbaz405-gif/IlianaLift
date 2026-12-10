# IlianaLift — Architecture Baseline

## Canonical project
- Repository: `emanshahbaz405-gif/IlianaLift`
- Branch: `main`
- Active app source snapshot: `floot-app/`
- Preserved legacy static website: repository root, `en/`, and `assets/`
- Imported earlier React engineering app: `engineering-app/` (legacy integration state; not the active auth/backend source)

No parallel repository or development branch is to be created. Preserve prior source until its replacement has been integrated and reviewed.

## Active platform and backend
Floot is the selected application platform and backend provider. The IlianaLift Floot project uses its managed PostgreSQL database and Floot runtime/endpoints. GitHub stores source snapshots and history only; database rows, runtime credentials, passwords, session cookies and secrets must never be copied into Git.

The public application owns its customer/staff account experience. Floot's internal viewer identity is not a substitute for public customer authentication.

### Authentication
- Email and password sign-up/sign-in.
- Server-side password hashing and session records.
- Password reset flow.
- User identity is loaded from the server session and the database on protected requests.
- Public self-registration can create only `customer` accounts.

### Roles and authorization
PostgreSQL enum: `app_role = customer | partner | admin`.

- **Customer**: may access their own account and, as those workflows are implemented, only their own inquiries, quotations, orders, project files and service cases.
- **Partner**: may access the engineering workspace and only assigned projects/records once those workflows and assignment checks are implemented.
- **Administrator**: may manage user roles through admin-only server endpoints and, as built, business records and assignments.
- Every privileged endpoint must verify the server-loaded user role. Client-side route guards improve navigation but are not an authorization boundary.
- Public registration cannot choose a partner/admin role.
- Role changes are serialized; the current admin cannot demote their own account, and the last admin cannot be demoted.

Current admin UI provides account listing, search, counts by role, and role assignment. Customer/partner business data workflows, audit-event history, invitation flow and full organization-level permissions remain future work.

## Floot/GitHub source synchronization
The Floot project is the live editing/runtime environment; `floot-app/` is its source snapshot inside the canonical GitHub repository. After a coherent Floot change:
1. Read the latest Floot source and version.
2. Synchronize changed files into `floot-app/` on GitHub `main`.
3. Verify the resulting commit and required file paths.
4. Never copy database contents or secrets.
5. Do not publish production or change DNS without owner approval.

The source snapshot is Floot-native and relies on Floot runtime services; it is not a standalone Vite/Node deployment package.

## Legacy engineering app migration
`engineering-app/` was imported from the earlier ElevatorDesign repository. It still contains Supabase client code and SQL migrations. Those migrations were copied as source files, not applied to the selected Floot database. Do not reconnect or provision Supabase for IlianaLift. Before retiring this legacy code:
1. Map its CAD/domain functionality against the active Floot lab/CAD pages.
2. Port any missing functionality into the active Floot source.
3. Replace its old auth/profile/project persistence with Floot-backed endpoints and data model.
4. Confirm no remaining runtime dependency on Supabase.
5. Only then remove obsolete files and dependencies.

## Product delivery order
1. Public bilingual website and responsive layouts.
2. Email account system, role enforcement and admin account management.
3. Customer/partner workflows: inquiries, quotations, orders, assignments and tracking.
4. Unified engineering project model and parts library.
5. 2D drafting, 3D model and versioned CAD workspace.
6. Deterministic engineering calculation modules tied to validated model revisions.
7. Auditability, security review, accessibility and authorized tests.
8. Production publishing and custom domain only after explicit owner approval.

## Engineering safety
- Project units and coordinate systems are explicit.
- Engineering outputs record input revision, units, assumptions, formulas/rule version, warnings, validity range and timestamp.
- Calculations must be deterministic and documented.
- No output is represented as construction approval without qualified human review.
- Do not invent company claims, prices, certifications or engineering standards.

## Testing and release controls
No build, browser test, automated test or security test is to be run until the owner authorizes it. No production publish, DNS or domain changes without explicit approval. Source commits alone do not prove runtime correctness.
