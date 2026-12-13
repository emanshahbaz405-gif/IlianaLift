# Development Workflow

## Source of truth
- Canonical repository: `emanshahbaz405-gif/IlianaLift`
- Canonical branch: `main`
- Frontend source: `engineering-app/`
- Backend source: `cloudflare/worker/`
- Architecture: React + TypeScript/Vite, Cloudflare Worker, Cloudflare D1
- The Floot source archive was removed from `main` after its capability inventory; use the disposition and migration audit documents for historical context.

GitHub is authoritative for source code and documentation. Do not create parallel repositories or long-lived branches unless the owner explicitly authorizes them.

## Provider roles
- GitHub: source, documentation, review history and CI evidence.
- Cloudflare: current Worker/D1 provider reflected in repository configuration.
- Floot: legacy/source reference or a narrowly scoped environment for checking historical behavior; not the current default backend or routine development surface.
- Supabase: not selected for IlianaLift. Old imported migration files are archival only and must not be executed or connected to another project.

## Routine workflow
1. Inspect current `main` and relevant files before editing.
2. Make focused changes directly in the canonical repository.
3. Update documentation whenever architecture, API contracts, runtime asset delivery or operational state changes.
4. Commit related documentation/source changes with clear messages.
5. Verify the resulting commit and paths through GitHub.
6. Keep secrets, live database rows and session material outside Git.

## Cloudflare and database changes
- Treat Worker source, deployed Worker version, D1 schema and live D1 data as distinct states.
- A source change does not automatically deploy a Worker.
- A Wrangler binding does not prove a live database is reachable.
- Schema changes require explicit, versioned migrations; do not infer schema changes from application code or run old Supabase migrations against D1.
- Destructive data changes, production deployment and DNS/domain updates require explicit owner approval.

## Floot synchronization
Floot is not the active app source of truth. If a legacy Floot feature is being evaluated, compare it against the React/Cloudflare implementation and port only a proven missing capability. Do not assume that GitHub changes sync to Floot, or that Floot changes sync to GitHub.

## Validation policy
- Respect the owner's current authorization regarding tests and builds.
- A GitHub Actions run may execute automatically after a commit. Report its actual jobs and result; do not describe it as a manually requested test.
- Distinguish lint/typecheck/build/unit tests from browser, security, CAD geometry, engineering and production validation.
- Never claim runtime success from source inspection alone.

## Project structure
- `engineering-app/`: active React/TypeScript app source.
- `cloudflare/worker/`: API Worker and Wrangler configuration.
- `docs/`: architecture, migration, CAD and operational design records.
- No Floot or Supabase source folders remain in `main`; their historical decisions are documented under `docs/LEGACY_*`.
