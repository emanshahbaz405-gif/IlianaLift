# Feature Tree and dependency rebuild — audit and implementation record

Date: 2026-12-21
Repository: `emanshahbaz405-gif/IlianaLift`
Base commit: `cf37fafa457989f6e0bb02d7de75b6df2da10138`
Target branch: `main`

## Existing capabilities retained

- Existing feature graph, dependency extraction, topological ordering and cycle detection.
- Missing input/dependency and duplicate output preflight checks.
- Transactional recompute staging and rollback.
- Existing OCCT operation executor and persistent topology lineage.
- Existing project feature records, suppression, removal, labels and 30-step in-session undo/redo.

## Changes in this implementation

1. Replay contract distinguishes `rebuilt` from `preserved`. Legacy or unsupported operations retain their exact snapshot for compatibility, but are no longer counted as successfully regenerated.
2. Downstream operations may consume a preserved upstream snapshot, while the result and UI continue to report the upstream operation as preserved.
3. Recompute accepts a project-current guard. If the project changes during an asynchronous worker run, the staged result is discarded and the original parts are returned.
4. The workbench checks the exact project object/revision source before applying results, preventing stale recompute output from overwriting newer edits.
5. Feature Tree displays direct upstream and downstream relationships, graph preflight problems, and the last recompute outcome. Snapshot preservation and true OCCT rebuild have distinct labels.
6. Regression coverage includes preserved legacy snapshots, downstream replay, stale asynchronous results, suppression propagation, missing snapshots and transactional rollback.

## Explicit non-goals

- No rewrite of the dependency graph algorithm or Sketch constraint solver.
- No replacement of the project model, feature record schema or persistent topology reconciler.
- No new Git branch.
- No claim that every legacy/imported operation can be reconstructed from editable parameters.
- Undo/redo remains the existing 30-step in-session history; durable cross-session operation-level undo is a separate project.

## Acceptance criteria

- Unsupported/legacy operation is visibly marked as snapshot-preserved, never as rebuilt.
- A downstream supported operation can replay from the preserved upstream B-rep snapshot.
- Any failure or stale project revision leaves the previously committed part set untouched.
- Dependency relationships and graph errors are visible in Feature Tree.
- Existing supported OCCT replay path remains compatible.
