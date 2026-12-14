# IlianaLift — Post-Stage-5 P0 and CAD Preflight

**Audit date:** 2026-12-14  
**Base commit:** `bed9b3826894816ab7c2bda49bc9cc315df9a00f`  
**Purpose:** record verified post-merge CI evidence, production release blockers, and the next CAD engineering gates. This document is preparation only; it does not authorize production changes.

## 1. Git and CI disposition

- Selective Stage-5 work from PR #20 was integrated through PR #22, based on the current `main`, without merging PR #20's divergent history.
- PR #22 is merged. Merge commit: `bed9b3826894816ab7c2bda49bc9cc315df9a00f`.
- PR #20 remains closed and unmerged; its full branch/history was not merged.
- All four PR #22 workflow runs passed on head `8d5396a5216bd567a050296108f9bcd884ae622f`:
  - IlianaLift CI — unit tests, production build validation, ESLint, TypeScript and dependency audit.
  - Project core quality — project schema and Worker ownership tests, production build validation, lint/type checks and dependency audit.
  - OCCT WebAssembly integration — real browser-based OCCT geometry/topology fixtures; reproducible BREP fixture artifact uploaded.
  - OCCT exact contact smoke — exact BREP contact cases in Chromium; contact measurements uploaded.
- All four workflows were then re-run on the merge commit on `main`; all four passed.
- These results validate the tested source and CI environment. They do not prove production deployment, production D1 migration, public-domain routing, supplier-certified CAD, or industrial engineering certification.

## 2. Production state — release blockers

The read-only Cloudflare audit recorded in `docs/PRODUCTION_DEPLOYMENT_READINESS.md` found:

- Production D1 `ilianalift-app` has the baseline tables `users`, `sessions`, `elevator_projects`, and `auth_attempts`; no migration ledger was present at audit time.
- Production lacks `users.role`, project version/revision columns, engineering snapshot tables, OTP tables, consultation tables, and commercial workflow tables.
- The deployed Worker predates the current `main` source. A successful GitHub workflow is not a deployment.
- Required Worker secrets were not present in the read-only secret inventory at audit time.
- No custom Worker domain/route or stored DNS records for the site zone were observed; frontend hosting was not verified.
- Partner project assignment and partner-scoped authorization are not ready to enable.

**No production migration, SQL write, secret update, Worker deployment, DNS change, frontend deployment, or real SMS test is authorized or performed by this preflight.** Refresh every live finding immediately before release.

## 3. Migration review — static source inspection

Migration order in `cloudflare/worker/migrations/` is:

1. `0001_baseline.sql` — idempotent baseline table/index creation.
2. `0002_versioned_projects.sql` — adds `schema_version` and `revision` to `elevator_projects`.
3. `0003_engineering_project_snapshots.sql` — engineering project, snapshot and chunk tables.
4. `0004_role_based_access_control.sql` — adds customer/partner/admin role, preserves legacy `is_admin=1`, and creates admin audit log.
5. `0005_contact_otp.sql` — OTP challenge and send-limit tables.
6. `0006_consultation_requests.sql` — single-use verification tickets and consultation/history tables.
7. `0007_commercial_workflows.sql` — inquiries, quotations, orders, after-sales services and business audit log.

Static review confirms that `0002` and `0004` use `ALTER TABLE ... ADD COLUMN` and are not idempotent if their columns already exist. The production audit reported those columns absent, but this must be rechecked against the live schema and a protected export immediately before migration. Do not manually mark migrations as applied or edit the migration ledger to bypass reconciliation.

### Required release preflight

- Confirm Cloudflare account, Worker name, D1 database ID and production config.
- Export and verify a protected Production D1 backup outside the repository.
- Inspect the complete live schema and migration state; reconcile baseline tables with `0001` before Wrangler applies the ordered migration set.
- Confirm the pending migration list is exactly `0001`–`0007` and that the reviewed source commit is the intended release.
- Confirm the production secret inventory and configure only approved secrets through Cloudflare secret storage; never commit secret values.
- Deploy the Worker only after schema and secrets are ready, then verify its exact version and bindings.
- Bootstrap the first administrator with the one-time secret, verify the audit record, and remove the bootstrap secret.
- Run controlled OTP, consultation, commercial ownership, save/reload/revision and rollback checks using test accounts and controlled phone numbers.
- Keep partner access disabled until assignment-level authorization and its tests pass.
- Select frontend hosting, configure DNS/TLS, same-site cookies and CORS, then verify from an external client.
- Keep rollback instructions and a verified backup available before any write.

## 4. Remaining P0 engineering gates

| Gate | Required proof before release |
|---|---|
| RBAC | Customer default role; admin-only role changes; last-admin protection; ownership checks; partner assignment authorization; audit trail. |
| OTP | Persian/Arabic digit normalization; `^09\\d{9}$` validation; hashed short-lived one-time codes; resend/attempt/IP limits; no raw OTP or secrets in logs. |
| Consultation | Anonymous account-free request with verified phone; status history; admin workflow and abuse controls. |
| Commercial | Inquiry → versioned quotation → accept/reject → order; unique identifiers; audit trail; strict customer ownership. |
| Project persistence | Snapshot save/reload, chunk integrity, optimistic revision conflict, owner isolation and bounded payload checks. |
| Public release | Current Worker and frontend deployed to verified domains; TLS, CORS, cookies, DNS and rollback validated. |

## 5. CAD next-stage plan

The Stage-5 merge improves curve-aware Sketch constraints, Feature Graph ordering, selected OCCT chained BREP tests, source-kind-aware topology lineage checks, assembly QR solving and manufacturer-reference validation. It is a meaningful integration milestone, not proof of a complete professional CAD system.

Next work should proceed in this order:

1. **OCCT asset reproducibility:** pin the OCCT WASM/runtime build and self-host versioned JS/WASM assets; remove the external CDN runtime dependency from production execution.
2. **Feature Graph ↔ OCCT execution:** define transaction boundaries, dependency invalidation, rebuild ordering, failure rollback and stable feature output identity; expand tests for all supported feature types.
3. **Persistent topology:** use OCCT operation history and explicit source-to-result lineage across Boolean, Fillet, Shell and Loft; test ambiguous splits/merges and parameter edits, not only hash matching.
4. **Sketch solver qualification:** analytic Jacobians, DOF reporting, redundant/conflicting constraint classification, singularity recovery, and regression fixtures for lines, arcs, circles and splines.
5. **Assembly:** constraint graph, loop closure, mobility/DOF, residual reporting and robust near-singular solving; verify mechanism behavior rather than solver success alone.
6. **Engineering validation:** obtain traceable supplier STEP files and approved standards/reference data; keep unverified catalogue dimensions clearly marked as references.
7. **Drawings and reports:** dimensioned 2D manufacturing/installation drawings, tolerances/GD&T and traceable calculation reports.

No claim of industrial readiness or certified lift-design compliance should be made until independent engineering validation is complete.

## 6. Explicit stop conditions

Stop the release if the account/database identity, backup, migration list, source revision, secret configuration, public routing, or ownership tests do not match the reviewed plan. Do not run old Supabase migrations or reconnect legacy Floot services as part of this release.
