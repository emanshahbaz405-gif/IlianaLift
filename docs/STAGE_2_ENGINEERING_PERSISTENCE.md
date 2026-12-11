# Stage 2 — Full engineering project persistence

## Scope

This change adds an authenticated D1 persistence path for the complete advanced engineering model. It is separate from the legacy parameter-only `elevator_projects` API so existing records and clients are not silently reinterpreted.

## Storage model

- `engineering_projects` is the owner-scoped project head and current revision.
- `engineering_project_snapshots` is an immutable revision manifest with parent revision, byte length, chunk count and whole-document SHA-256.
- `engineering_project_chunks` stores ordered base64-encoded UTF-8 chunks with per-chunk SHA-256.
- The serialized snapshot contains the entire `EngineeringProjectModel`: parameters, parts and OCCT mesh/geometry payloads, assemblies, sketches, joints, constraints, features/Feature Graph, analysis and review state.
- D1 remains the sole storage provider in this stage. No R2 bucket, external storage service, production migration or deployment is configured by this PR.

## Limits and consistency

- Maximum serialized document: 5 MiB UTF-8.
- Raw chunk size: 24 KiB; maximum 256 chunks.
- Every read verifies chunk order, chunk hashes, declared byte length and whole-document hash before returning the document.
- Every write creates a new immutable snapshot and advances the project head only if the expected revision matches.
- Owner-scoped endpoints list snapshot history and retrieve a selected historical revision; restoring an older model must be saved as a new head revision, preserving the intervening history.
- Project and snapshot reads/writes are scoped by the authenticated session user ID. Missing or foreign-owned IDs return the same 404 response.
- A 409 revision conflict is never automatically overwritten; the client must reload or provide an explicit merge workflow.

## Client serialization

Typed arrays and ArrayBuffers are tagged during serialization and reconstructed on load. The current model must remain JSON-compatible apart from those supported binary views; unsupported class instances or cyclic references are not supported by this format.

## Autosave and recovery

The persistence API supports repeated revision-checked writes and full cross-device reload. The UI must debounce writes, surface offline/conflict/error state, and keep a recoverable local draft. Server persistence is not considered active for a project until its first explicit save succeeds. Offline drafts are not authoritative and must never overwrite a newer server revision without conflict handling.

## Security and operations

- All endpoints require the existing HttpOnly session.
- Owner ID is derived only from the session, never from request data.
- No secrets or production data are included.
- Migration `0003_engineering_project_snapshots.sql` was applied to the isolated Cloudflare D1 Preview database `ilianalift-preview` on 2026-12-11. The migration ledger and all three tables were verified; Preview contained zero users, projects, snapshots and chunks before/after migration. Production D1 was not changed.

## Verification status

Automated Worker tests were added for owner isolation (list/read/update/delete), complete document round-trip, immutable revision creation, stale multi-device writes, and corrupted snapshot rejection. The test command now includes the new Worker suite. Per the project instruction, no tests, typecheck, lint, build, browser E2E, or Worker deployment were run for this change. The Preview D1 migration was executed and schema-verified as described above; no production migration or data migration was run.

Before release, run the suite against the migrated D1 Preview database and add/execute boundary tests for 5 MiB payloads, missing chunks, checksum mismatch, typed-array round-trip, offline browser recovery, and simultaneous requests from two independent sessions. Deploy the branch only to the isolated Worker Preview after confirming its bindings and origin settings, then exercise the API from two authenticated test accounts. Also verify the actual CAD workbench state after reload on a second device; the automated mock-D1 suite does not prove browser persistence or production D1 behavior.
