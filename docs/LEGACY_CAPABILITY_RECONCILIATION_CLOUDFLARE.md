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

## Corrected active-application map from source inspection

The initial table below described intended porting before the current application paths had been fully checked. Direct source inspection on `main` changes the disposition substantially:

- The active React application is `engineering-app/`, not `floot-app/`. The repository README still describes Floot as active, so README is stale and must be reconciled separately after the application map is complete.
- The Cloudflare Worker is `cloudflare/worker/src/index.js`; its README documents auth/session endpoints and full project CRUD routes (`GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/:id`).
- The React API client is `engineering-app/src/lib/api.ts`; project CRUD client functions are in `engineering-app/src/lib/projects.ts`.
- `engineering-app/src/pages/DashboardPage.tsx` already lists projects, opens them, duplicates them through `createProject`, and deletes them through the Cloudflare API client. Thus the legacy Floot dashboard's primary user capabilities already have a Cloudflare-era counterpart; the Floot page itself should not be ported.
- The active app already contains `engineering-app/src/components/cad/CadAdvancedTools.tsx`, with sketch/constraint/assembly/interference/OCCT-related functionality. The legacy branch's similarly named `floot-app/components/CadAdvancedTools.tsx` is a different implementation and must not overwrite the active component.
- The legacy branch's i18n provider and translation files live under `floot-app/helpers/`; the active app has its own `engineering-app/src/i18n/` system. Only missing translation strings or UX gaps should be ported after a key-by-key comparison.
- The legacy branch's delete endpoint uses Floot's Kysely database and session helpers. It is not compatible with the Cloudflare Worker and is already functionally represented by the Cloudflare DELETE route plus `engineering-app/src/lib/projects.ts`.

Consequently, the initial assumption that the project dashboard and core CAD tools need to be ported is not supported by the active source tree. The right next step is a capability-by-capability comparison against `engineering-app/` and `cloudflare/worker/`, not adding parallel `floot-app/` pages to main.

## Legacy capability inventory and disposition

| Capability in legacy branch | Evidence in legacy diff/source | Required disposition for Cloudflare main |
|---|---|---|
| Project dashboard and project listing | `floot-app/pages/projects.tsx`; active `engineering-app/src/pages/DashboardPage.tsx` | Already represented in the active app. Do not port the Floot page; compare any small UX-only gaps. |
| Open saved project | Active `DashboardPage.tsx` navigates to the designer using project ID | Existing active behavior; inspect project load path for category/model compatibility only. |
| Duplicate project | Active `DashboardPage.tsx` calls Cloudflare-backed `createProject` with copied category/specs | Existing active behavior. Verify whether nested CAD model data is part of the active project's persisted schema before considering any enhancement. |
| Delete project | Active Worker route `DELETE /api/projects/:id` and client `deleteProject` | Already represented. Do not port the Floot/Kysely endpoint. Review server-side owner scoping in Worker source. |
| Persian/English translations | Legacy `floot-app/helpers/i18n.tsx`; active `engineering-app/src/i18n/` | Separate localization system already exists. Compare coverage and port only missing strings/behavior; do not copy provider wiring. |
| Home/start and category selection | Legacy `floot-app/pages/_index.tsx` | Compare against the current public site and CAD entry flow; port only missing customer-facing behavior and preserve current brand/content. |
| Elevator category catalog/spec form | Legacy branch references existing catalog and `LegacyLiftDesignerPanel` | Compare with current central model and active category catalog; avoid duplicating formulas, fields or conversion logic. |
| Escalator project entry | Legacy `escalator-workspace.tsx` | Verify equivalent active workflow; port missing domain behavior without Floot-specific routing or storage. |
| CAD advanced tools, constraints, feature tree, interchange and engineering panels | Legacy changes under `floot-app/components/`; active `engineering-app/src/components/cad/CadAdvancedTools.tsx` | Active CAD already contains a separate implementation. Compare behavior and model contracts item-by-item; do not copy components wholesale. |
| Admin dashboard additions | Legacy `floot-app/pages/admin.tsx` | Map to current Cloudflare role model and Worker authorization. Preserve admin-only server enforcement; do not trust client-side role checks. |
| Password forms | Legacy Floot auth components | Do not port provider-specific auth calls. Compare UX only; current Cloudflare auth/session contract remains authoritative. |
| PWA manifest/service worker | Identified in the old engineering-app inventory | Defer until production hosting/domain and cache-scope strategy are settled; do not copy a service worker with unverified scope. |
| Phone/profile fields | Legacy Supabase profile model | Do not restore Supabase schema. Add to Cloudflare D1 only after product requirements and verification policy are explicitly decided. |

## Ordered reconciliation workflow

### Phase 1 — Complete the source audit
- Inspect all 29 changed paths and all 81 unique commits, not only the latest file snapshot.
- Completed initial source-tree check: the legacy dashboard CRUD and CAD capabilities are already represented in `engineering-app/` with Cloudflare API integration; this is not yet a full feature-parity audit of every CAD panel.
- Classify each change as: already present in main, reusable domain logic, reusable UI behavior, provider-specific/obsolete, or unsafe/unknown.
- Identify any assets, migrations, tests, and files that are not represented in the current 29-file compare result.
- Record exact target paths and evidence for each reusable item.

### Phase 2 — Build a Cloudflare-compatible implementation map
- Map each reusable API behavior to the current Worker routes and D1 schema.
- Confirm the active app's route, localization, project model, and CAD architecture before editing.
- Define request/response contracts and authorization requirements before porting project CRUD behavior.
- Resolve conflicts with the active main implementation explicitly; no blind overwrite.

### Phase 3 — Port in small, reviewable units
No wholesale port is approved by the current evidence. First complete the parity audit, then implement only confirmed gaps:
1. Confirm project load/save schema parity, especially advanced CAD model data and escalator projects.
2. Compare all legacy CAD panel changes with the active `engineering-app/src/components/cad/` and related helpers; port only missing, technically compatible behavior.
3. Compare Persian/English string coverage and missing public start/category-selection UX.
4. Compare admin/profile behavior against Cloudflare Worker authorization and current D1 schema.
5. Defer PWA until deployment origin and service-worker scope are confirmed.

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

## Detailed CAD file-by-file audit (2026-12-11)

The 29-path compare result was narrowed to the CAD-related source files. The following comparisons were made between `migration/legacy-capability-transfer` and the corresponding active `main` files. These are source-level findings only; no runtime or geometric validation was run.

| CAD area | Legacy source | Active main source | Source comparison | Disposition |
|---|---|---|---|---|
| Advanced Sketch/CAD tools | `floot-app/components/CadAdvancedTools.tsx` | `engineering-app/src/components/cad/CadAdvancedTools.tsx` | Active version has a typed `OcctWorkerResult` contract, including topology identity/evolution, interference result metadata, validity, surface area and center of mass. Legacy uses `any` for worker results. Main has the same main tool flows plus more explicit result typing. | No legacy-only capability found; keep active version. |
| Constraint panel | `floot-app/components/CadConstraintPanel.tsx` | `engineering-app/src/components/cad/CadConstraintPanel.tsx` | Exact same blob SHA in the two refs. | Already identical; no port. |
| Feature Tree | `floot-app/components/CadFeatureTree.tsx` | `engineering-app/src/components/cad/CadFeatureTree.tsx` | Both show feature history and topology change counts. Active version reads indexed evolution fields (`modifiedIndexed`, `generatedIndexed`, `deletedIndexed`); legacy reads non-indexed fields. | Main is newer; do not overwrite. |
| Sketch constraint kernel | `floot-app/helpers/cadKernel.ts` | `engineering-app/src/engineering/cadKernel.ts` | Same 790-line kernel family. Main adds an early exit when the linear system cannot produce a delta (`if (!delta) break`) and has type-only adjustments around arc/NURBS sampling; no missing legacy solver capability was identified. | Main is safer/newer; no port. |
| Feature dependency/recompute graph | `floot-app/helpers/cadFeatureGraph.ts` | `engineering-app/src/engineering/cadFeatureGraph.ts` | Exact same blob SHA. Includes dependency ordering, cycle/missing-input checks, suppression propagation, blocked downstream features and rollback on failure. | Already identical; no port. |
| OCCT feature executor | `floot-app/helpers/occtFeatureExecutor.ts` | `engineering-app/src/engineering/occtFeatureExecutor.ts` | Main has a typed worker-result contract and carries topology identity/evolution through the mesh payload; legacy uses `any`. The operation routing is otherwise the same. | Main is newer; no port. |
| Persistent topology/lineage | `floot-app/helpers/persistentTopology.ts` | `engineering-app/src/engineering/persistentTopology.ts` | Exact same blob SHA. The active implementation reconciles indexed OCCT evolution and composes cross-dimensional lineage through face/edge/vertex mappings. | Already identical; no port. |
| OCCT worker | `floot-app/workers/occt-cad-worker.js` | `engineering-app/public/workers/occt-cad-worker.js` | Exact same blob SHA. Both expose sketch solid, Boolean, Loft, Sweep, Fillet/Chamfer, Shell, Hole, Pattern, Offset, transforms, import/export, inspection and interference operations. | Already identical; no port. |
| Central engineering project model | `floot-app/helpers/engineeringProjectModel.tsx` | `engineering-app/src/engineering/engineeringProjectModel.tsx` | Exact same blob SHA. Feature records, B-rep data, source part IDs, sketch references and topology metadata are already present in active model. | Already identical; no port. |
| Elevator/escalator workspaces | `floot-app/pages/cad-workspace.tsx`, `floot-app/pages/escalator-workspace.tsx` | `engineering-app/src/pages/AdvancedCadWorkbench.tsx` plus active workspace entry points | Legacy pages are provider-bound and much larger. Main composes elevator/escalator project state through the central model and reusable advanced workbench, including feature recompute and CAD tools. No proven unique CAD algorithm in the legacy page was found in this pass. | Do not copy pages; investigate only any specific workflow gap later. |

### Specific requested operations

- **Sketch / solver:** the active kernel supports the same family of numerical constraints and sketch sampling as the legacy kernel. This remains a custom numerical solver, not a fully industrial Sketcher solver. Main includes a guard for a failed linear solve. No legacy-only arc/spline/constraint solver behavior was identified.
- **Feature Tree:** the active tree is aligned with the feature graph and indexed topology evolution. Its topology count display is more consistent with the indexed lineage records than the legacy version.
- **Topology:** both branches use the same persistent topology implementation and the same OCCT worker source. The implementation uses OCCT evolution maps plus indexed face/edge/vertex incidence information; it is not merely hash matching. It still requires operation-specific validation for ambiguous/split/merge cases.
- **Boolean:** the worker supports fuse, common/intersection and cut, and attempts to preserve OCCT history maps with a fallback to the corresponding Boolean operation.
- **Fillet:** implemented through OCCT edge modification with history mapping; selection can be restricted to selected edge indices.
- **Shell:** implemented through OCCT shelling of a selected face on a single solid, with history mapping and fallback.
- **Loft:** implemented through OCCT loft across two or more closed sketch sections; the worker checks matching closed-loop counts and processes inner loops as cuts. This is a bounded implementation, not proof of arbitrary production-grade loft robustness.
- **Validation status:** presence of an operation in the worker is not proof that all geometry cases succeed. No tests/builds or runtime geometry cases were executed in this audit.

### CAD audit conclusion

At this point, **no unique CAD capability has been found in the legacy branch that is absent from the active CAD implementation**. The meaningful differences found so far favor the active `engineering-app/` version: stronger TypeScript contracts, indexed topology-evolution display, and a solver failure guard. The legacy branch must remain untouched until the remaining changed files and commit history are accounted for, but there is currently no evidence supporting a CAD code port from it.

## Current phase status

- Phase 1 in progress: branch divergence and all 29 changed paths inspected; detailed source comparison completed for the principal CAD kernel, panels, topology, feature graph, executor, OCCT worker and central model. Remaining non-CAD changed paths and commit-level history still require audit.
- Confirmed: dashboard CRUD, project opening, duplicate/delete behavior, active CAD tools, and a separate active i18n system already exist under `engineering-app/` with Cloudflare API integration.
- CAD audit finding: no unique legacy-only capability has been identified in Sketch/solver, Feature Tree, persistent topology, Boolean, Fillet, Shell or Loft. The active main implementation is equal or newer in the compared files.
- Confirmed: the legacy migration branch's implementations are Floot-specific and must not be copied as-is.
- Found documentation drift: root `README.md` still calls Floot active, while `cloudflare/worker/README.md` and the active API client document the Cloudflare application. Root README needs a separate correction after full path audit.
- No source feature has yet been ported; current work is audit and architecture reconciliation.
- No tests, builds, CI, deployment, database writes, merge to main, or branch deletion performed.
