# Sketch-to-solid, Feature replay and topology validation

Date: 2026-12-21
Branch: `main`

## Implemented

### Sketch profile validation and native OCCT geometry

- Closed Sketch profiles are converted to native OCCT wires and faces before extrusion or revolution.
- Profile validation rejects self-intersections, duplicate boundary segments, invalid/zero-area faces, disjoint outer loops, overlapping holes and zero-thickness/tangent hole boundaries.
- Curved boundaries are adaptively sampled for clearance validation using a 0.0025 mm chord tolerance, maximum subdivision depth 18 and a 65,536-point safety cap. Polyline boundaries are sampled edge-by-edge without unnecessary curve subdivision.
- Sketch-to-solid supports extrusion and revolution. Revolution angle is configurable from 1 to 360 degrees in the CAD panel.
- Loft creates native B-rep solids from at least two parallel sections on a common plane, with strictly monotonic section offsets.
- Loft validates every section independently, rejects self-intersecting loops, invalid holes and near-zero walls, and checks corresponding profile types and polyline point counts.
- When a Loft has multiple inner loops, stable unique `loftCorrespondenceId` values are required and used to match each hole across sections. The outer loop must retain its identity.
- Sweep creates a native OCCT pipe/sweep solid from a closed source profile and a polyline path.

### Feature history and source-driven replay

- Sketch extrusion/revolution, Loft and Sweep retain source Sketch IDs and operation parameters in Feature history.
- Recompute reads the current source Sketch geometry rather than silently reusing the original profile snapshot.
- Sweep replay requires the current source Sketch and its closed profile entity. If either is missing, replay fails instead of treating a stale snapshot as a successful rebuild.
- The Feature Graph tracks source Sketch revisions and identifies stale downstream features.
- A feature's source Sketch revision is refreshed only when that feature is actually rebuilt successfully. Preserved snapshots do not clear stale status.
- Recompute remains transactional: a failed feature rolls back the output set; downstream features are not falsely reported as current.
- Persistent topology identity reconciliation continues to use OCCT topology evolution and upstream identities where available.

## Regression coverage

- Real OCCT WebAssembly tests cover native Sketch extrusion, full and partial revolution, Sweep, holes, self-intersection rejection, near-tangent clearance, Loft section validation, stable multi-hole correspondence, topology evolution and exact contact.
- Feature replay tests change the source Sweep profile and source extrusion profile, verify changed B-rep volumes, confirm stale dependencies before replay and confirm provenance refresh only after successful replay.
- A project-model regression confirms that preserving a prior feature snapshot does not clear a stale Sketch revision.
- Existing dependent Feature Graph chain tests remain in place.

## Explicit limitations / not yet certified

- Loft currently requires parallel sections on one common Sketch plane with monotonic offsets. General 3D section planes and twist/guide-curve control are not implemented.
- Multi-hole Loft requires explicit stable correspondence IDs; automatic geometric matching of arbitrarily changing hole layouts is intentionally not guessed.
- Sweep currently builds a polyline spine from supplied 3D points. Curved NURBS spines, binormal/frame control, profile twist and self-intersection/undercut prevention along the entire swept path remain future work.
- Revolution currently uses the configured plane's predefined axis; arbitrary user-defined axis selection and multi-axis revolve are not yet exposed in the UI.
- Feature-level Boolean, Fillet, Shell and topology references are supported by the existing OCCT executor, but the breadth of edge cases and persistent naming under complex topology changes still needs more fixtures.
- Sketch solver equations and existing constraint architecture were not rewritten.
- Native B-rep creation and validity checks do not by themselves establish manufacturability, tolerances, material behavior or engineering certification.

## Verification policy

- All edits remain on `main`; no feature branch is created.
- APK generation is intentionally deferred. The signed release APK will be built once, after design, assembly, calculations, safety evidence, drawings, BOM and manufacturer traceability are complete.
