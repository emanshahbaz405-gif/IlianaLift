# CAD kernel validation plan

## Purpose and execution rule

This is the acceptance plan for the OCCT-backed CAD operations and persistent topology lineage. It is a test specification only. No tests, builds, browser sessions or kernel operations are executed by adding this document. Execution remains gated by the project owner's explicit authorization.

## Gate 0 — reproducible runtime

- Pin the worker, `occt-wasm` JavaScript glue and WASM to one immutable release.
- Verify that the CAD worker and kernel assets load from the intended first-party origin.
- Record browser version, OS/device, asset digests, OCCT package version and operation tolerances with every run.
- Confirm errors are returned to the UI without leaving the worker, object URLs or kernel handles alive.
- Verify the source B-rep remains unchanged when an operation fails.

## Gate 1 — Boolean operations

| Case | Input | Acceptance evidence |
|---|---|---|
| Fuse | Two overlapping boxes | Valid result; expected connected solid count; volume agrees with analytic reference within declared tolerance |
| Cut | Box minus fully contained cylinder | Valid result; expected through-hole topology and analytic volume |
| Common | Two overlapping boxes | Valid result; intersection volume agrees with analytic reference |
| Disjoint fuse | Separated solids | Compound/multiple-solid result is handled explicitly; no false single-solid assumption |
| Tangent/contact | Face-, edge- and vertex-contact inputs | Deterministic result classification; no silent conversion of contact to volumetric interference |
| Invalid input | Invalid or open B-rep | Controlled kernel error; source parts preserved |

For each case, capture shape validity, solid/shell/face/edge/vertex counts, volume, bounding box, B-rep round-trip and topology evolution maps.

## Gate 2 — Fillet and Chamfer

- Test a box with a known filletable edge subset and analytic expected volume/radius.
- Test seam/degenerate edges and an intentionally impossible radius.
- Verify faulty-edge diagnostics are mapped to the original selected edges.
- Verify that a Boolean compound is not passed directly to a solid-only finishing API.
- Verify all-edge mode is clearly distinguished from per-edge selection.
- Confirm failure preserves the source part and does not create a corrupt feature-history node.

## Gate 3 — Shell

- Test removal of each face orientation on a simple box with a known wall thickness.
- Test positive and negative thickness where supported.
- Test thickness near local feature size, invalid face index, non-manifold input and multi-solid input.
- Check resulting validity, open-face count, wall thickness samples, volume and bounding box.
- Replace index-only targeting with persistent face identity before claiming robust interactive face selection.

## Gate 4 — Loft

- Test two and three section profiles with matching topology and consistent orientation.
- Test sections with different vertex counts, reversed winding, non-planar placements and near-coincident sections.
- Test ruled and smooth modes separately.
- Test inner loops / holes, multiple nested loops, guide curves and section correspondence.
- Confirm whether the current API lofts wires or faces and whether the result is a shell or solid; reject or explicitly label non-solid results.
- Record volume, validity, solid count, section correspondence and evolution maps.

## Gate 5 — Persistent topology lineage

For every supported operation, compare source and target topology using OCCT evolution data, not hash equality alone:

- unchanged: same topological entity survives;
- modified: source entity maps to its modified descendants;
- generated: new entity has an explicit source/operation parent;
- deleted: source entity has no surviving target;
- split: one source maps to multiple distinct descendants, each with a distinct identity;
- merged: multiple sources map to one target with all parents recorded;
- ambiguous/unavailable: identity remains unresolved; never guess from array index or matching hash.

Run both single-operation and chained sequences. At minimum:

1. primitive → Boolean cut → Fillet;
2. primitive → Shell → Boolean cut;
3. two profiles → Loft → Fillet;
4. two solids → Fuse → Cut;
5. a split-producing Boolean followed by another topology-changing operation.

After each step, assert that all lineage indices refer to the correct immediate operation input/output, no source identity is duplicated across split descendants, deleted entities are not resurrected, and unresolved mappings remain explicitly unresolved.

## Gate 6 — feature recompute and persistence

- Edit an upstream sketch dimension and recompute all downstream features in dependency order.
- Suppress/unsuppress a feature and verify deterministic downstream state.
- Save/reload the project and compare feature graph, B-rep validity, topology registry and part identities.
- Force one executor failure and confirm atomic rollback to the last valid model.
- Verify undo/redo does not reuse stale topology indices.

## Release evidence required

A gate is complete only when its test inputs, expected values, actual values, tolerances, browser/device, logs and pass/fail outcome are stored as reproducible evidence. Source presence or successful compilation alone is not acceptance evidence. Engineering safety and standards compliance require a separate domain review with applicable standard editions and manufacturer evidence.
