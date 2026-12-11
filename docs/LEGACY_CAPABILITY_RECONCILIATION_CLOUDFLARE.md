# Legacy capability reconciliation plan — Cloudflare architecture

Date: 2026-12-11
Target branch: `migration/reconcile-legacy-capabilities-cloudflare`
Source branch under review: `migration/legacy-capability-transfer`
Target baseline: `main` (Cloudflare-backed application)

## Purpose

Recover useful capabilities from the legacy migration branch without merging its divergent Floot-era implementation into the current application. The current `main` branch is authoritative. This document is an inventory and controlled migration plan; it does not claim that the listed legacy features have already been ported or runtime-verified.

## Repository facts observed

- `main` and `migration/legacy-capability-transfer` have diverged.
- At the time of review, the legacy branch was 81 commits ahead and 88 commits behind `main`.
- The compare endpoint reported 29 changed paths in the legacy branch's current diff.
- The legacy branch's added migration document explicitly targets Floot and identifies Floot endpoints, tables, auth, and runtime as its destination.
- The current `main` implementation uses a Cloudflare Worker API and D1 persistence. The merged PR #3 records auth/session, profile, and per-user elevator-project CRUD migration to Cloudflare.
- Therefore, the old branch must not be merged wholesale and its Floot-specific endpoint, database, auth, or provider assumptions must not be copied into the active app.

## Migration invariants

1. `main` remains the only authoritative application baseline.
2. Keep the legacy branch unchanged until every useful capability is accounted for.
3. Do not reintroduce Supabase or Floot runtime dependencies.
4. Preserve current Cloudflare Worker, D1, authentication, session, authorization, and project ownership boundaries.
5. Preserve the current central engineering project model and active CAD/OCCT work; do not replace them with legacy implementations.
6. Port behavior and domain logic, not obsolete provider-specific wiring.
7. Do not delete legacy source, migrations, or branches until the inventory is closed and the owner explicitly approves cleanup.
8. No tests, builds, CI, deployment, database mutation, or production DNS changes are included in this migration phase unless separately authorized.

## Legacy capability inventory and disposition

| Capability in legacy branch | Evidence in legacy diff/source | Required disposition for Cloudflare main |
|---|---|---|
| Project dashboard and project listing | `floot-app/pages/projects.tsx` | Port UI behavior to the active app and Cloudflare project-list API; enforce authenticated owner scoping server-side. |
| Open saved project | Legacy dashboard maps a project record to the central model | Ensure project ID is loaded from Cloudflare API and restores the correct elevator/escalator workspace and model version. |
| Duplicate project | Legacy `duplicateEngineeringProject` use in dashboard | Port deep-copy semantics only if not already present; create a new server-owned record and independent project identity. |
| Delete project | Legacy `projects_DELETE` endpoint is Floot/Kysely-specific | Reimplement through Cloudflare Worker + D1; validate session, ownership, method, input and response contract. Never copy the legacy endpoint. |
| Persian/English translations | `floot-app/helpers/i18n.tsx`, `translations.ts` | Port translation content and UX into the active app's existing localization architecture, if absent. Do not copy React/Floot provider wiring blindly. |
| Home/start and category selection | Legacy `floot-app/pages/_index.tsx` | Compare against the current public site and CAD entry flow; port only missing customer-facing behavior and preserve current brand/content. |
| Elevator category catalog/spec form | Legacy branch references existing catalog and `LegacyLiftDesignerPanel` | Compare with current central model and active category catalog; avoid duplicating formulas, fields or conversion logic. |
| Escalator project entry | Legacy `escalator-workspace.tsx` | Verify equivalent active workflow; port missing domain behavior without Floot-specific routing or storage. |
| CAD advanced tools, constraints, feature tree, interchange and engineering panels | Legacy modifications under `floot-app/components/` | Treat as candidate UX/domain changes only. Compare individually with current CAD/OCCT implementation; never replace newer main implementations wholesale. |
| Admin dashboard additions | Legacy `floot-app/pages/admin.tsx` | Map to current Cloudflare role model and Worker authorization. Preserve admin-only server enforcement; do not trust client-side role checks. |
| Password forms | Legacy Floot auth components | Do not port provider-specific auth calls. Compare UX only; current Cloudflare auth/session contract remains authoritative. |
| PWA manifest/service worker | Identified in the old engineering-app inventory | Defer until production hosting/domain and cache-scope strategy are settled; do not copy a service worker with unverified scope. |
| Phone/profile fields | Legacy Supabase profile model | Do not restore Supabase schema. Add to Cloudflare D1 only after product requirements and verification policy are explicitly decided. |

## Ordered reconciliation workflow

### Phase 1 — Complete the source audit
- Inspect all 29 changed paths and all 81 unique commits, not only the latest file snapshot.
- Classify each change as: already present in main, reusable domain logic, reusable UI behavior, provider-specific/obsolete, or unsafe/unknown.
- Identify any assets, migrations, tests, and files that are not represented in the current 29-file compare result.
- Record exact target paths and evidence for each reusable item.

### Phase 2 — Build a Cloudflare-compatible implementation map
- Map each reusable API behavior to the current Worker routes and D1 schema.
- Confirm the active app's route, localization, project model, and CAD architecture before editing.
- Define request/response contracts and authorization requirements before porting project CRUD behavior.
- Resolve conflicts with the active main implementation explicitly; no blind overwrite.

### Phase 3 — Port in small, reviewable units
Recommended order:
1. Project dashboard: list/open/duplicate/delete, backed by authenticated Cloudflare Worker APIs.
2. Persian/English localization gaps in the current active application.
3. Missing public start/category-selection UX, after comparison with the current website.
4. Missing engineering/CAD UI behavior, one capability at a time, retaining active OCCT and central-model contracts.
5. Admin/profile enhancements only after authorization and data requirements are specified.
6. PWA only after deployment origin and service-worker scope are confirmed.

Each unit should be committed on this migration branch and reviewed against current main. Do not merge this branch as one large batch if independent PRs or commits can isolate risk.

### Phase 4 — Acceptance and cleanup
- Verify code-level parity against the inventory.
- Run tests/build/CI only when explicitly authorized by the owner.
- Confirm there are no active Floot or Supabase runtime dependencies introduced by the port.
- Confirm Cloudflare Worker authorization and D1 ownership checks for all user data operations.
- Obtain explicit approval before merging into main or deleting the old legacy branch.
- After merge, re-check that every useful legacy capability is represented in main before deleting the source branch.

## Acceptance criteria

- Every legacy change is accounted for with a disposition and target path.
- No useful, unique capability is silently discarded.
- No Floot/Supabase-specific runtime code is reintroduced.
- Current Cloudflare auth, D1 persistence, project ownership and central CAD model remain intact.
- Project operations cannot access another user's data.
- Localization is consistent across public, account, admin and engineering surfaces.
- CAD changes preserve current sketch/feature/OCCT behavior and project-model compatibility.
- The legacy branch remains available until the owner approves final cleanup.

## Current phase status

- Phase 1 started: branch divergence and current legacy diff paths inspected.
- Legacy Floot migration document read; it is not an authoritative description of the current Cloudflare architecture.
- No source feature has yet been ported by this document-only commit.
- No tests, builds, CI, deployment, database writes, merge to main, or branch deletion performed.
