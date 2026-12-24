# Project domain document — schema v1

## Canonical shape

The persisted project document is a versioned domain envelope. The API continues to expose the legacy-compatible `category` and `specs` fields while also returning a canonical `document`:

```ts
type ProjectDocumentV1 = {
  schemaVersion: 1;
  equipmentType: "elevator" | "escalator";
  category: ElevatorCategory;
  units: { length: "mm"; mass: "kg"; speed: "m/s"; angle: "deg" };
  parameters: Specs;
};
```

- `category` remains the existing category enum so old project rows and the current designer remain readable.
- `equipmentType` is derived from category; it is not stored as a second independent value.
- `parameters` is the same parameter object as the compatibility `specs` field. Do not maintain a second copy.
- Schema v1 accepts at most 80 scalar parameters; keys are bounded identifiers, values are finite numbers or strings up to 128 characters. Project JSON requests are limited to 64 KiB.
- Length, mass, speed and angle defaults are mm, kg, m/s and degrees. The field-specific key still defines which unit applies.

## Persistence and concurrency

D1 adds `schema_version` and `revision` to `elevator_projects`. Existing rows receive defaults `schema_version=1` and `revision=1`; their owner, name, category and specs are not rewritten. New projects start at revision 1. Updates increment revision atomically.

The update endpoint accepts `expectedRevision`. If another save has changed the record, the API returns HTTP 409 with `revision_conflict`; the client must reload and reconcile rather than silently overwrite the newer record. Legacy clients that omit `expectedRevision` remain temporarily compatible but do not receive optimistic concurrency protection.

All project list/read/update/delete SQL is scoped by authenticated `user_id`. An unowned or nonexistent project returns 404 so the API does not disclose another user's project existence. Copying is implemented as a new create request and therefore creates a new project owned by the current user.

## Relationship to the CAD model

The CAD workbench uses a separate `EngineeringProjectModel` (`schemaVersion: 2`) and dedicated `/api/engineering-projects` endpoints. Its full model snapshots are persisted in the separate `engineering_projects`, `engineering_project_snapshots` and `engineering_project_chunks` tables; typed arrays and `ArrayBuffer` values are serialized explicitly. Documents are limited to 5 MiB, split into 24 KiB chunks, and protected by per-chunk and whole-document SHA-256 checks. Saves use project revisions and return HTTP 409 on a stale `expectedRevision`.

This separation is intentional: the schema-v1 `elevator_projects` document described above still contains only legacy designer inputs and project metadata. It must not be interpreted as the storage location for the CAD feature graph, meshes, B-rep data or assemblies. The dedicated engineering-project snapshot store is the persistence path for those CAD records. Neither persistence nor a successful round-trip certifies engineering calculations, geometry or standards compliance.

## Local draft recovery

The designer keeps an unsaved draft in browser localStorage under a versioned key. Drafts contain only authenticated user ID, project name, category, scalar specs, project ID (when editing) and save timestamp; the storage key is scoped to the authenticated user to prevent cross-account draft exposure. A draft is offered for explicit restoration only when it is newer than the server's `updated_at`. Successful server save clears the local draft; network errors leave it available. Local drafts are device/browser-local and are not a backup or cross-device sync mechanism. Browser localStorage is not encrypted and is accessible to same-origin scripts; drafts must never contain credentials, tokens or secrets, and users should avoid draft recovery on shared or untrusted devices.

## Rollback

The Preview D1 pre-migration export completed before the schema change and supplied a pre-change Time Travel bookmark. If rollback is required, first restore the Preview Worker to its previous deployed version, then restore the Preview D1 to that bookmark using Cloudflare D1 Time Travel. The restore response supplies a new bookmark that can undo the restore itself. Do not run this restore against Production. For a future Production migration, record the pre-migration export and bookmark in the operator's secure runbook before applying any SQL.

## Migration and release safety

- `0001_baseline.sql` is an idempotent baseline matching the currently deployed D1 schema.
- `0002_versioned_projects.sql` adds version and revision columns without rewriting project rows.
- The migration is first applied to the isolated Preview D1 only. Production D1 is not changed by this PR.
- Before any future Production application: take a D1 export/backup, inspect the pending migration list, apply to Preview, run the API ownership/revision tests, verify schema and row counts, then prepare a rollback plan. Production requires separate explicit approval.
- The CAD and calculation payload remains conceptual engineering data. Schema versioning does not certify calculations, geometry or standards compliance.
