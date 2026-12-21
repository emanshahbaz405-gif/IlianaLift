# Sketch-to-Solid, Feature Tree and Persistent Topology — Audit and Implementation

Date: 2026-12-21
Repository: `emanshahbaz405-gif/IlianaLift`
Base: `main` after parameter-propagation acceptance
Scope: native Sketch geometry, OCCT solid generation, Feature dependencies/replay, and persistent face/edge identity.

## Baseline retained

The active Sketch entity model and numerical constraint solver remain in `engineering-app/src/engineering/cadKernel.ts`. The OCCT WebAssembly worker remains `engineering-app/public/workers/occt-cad-worker.js`, using the pinned `occt-wasm@5.27.0` runtime. Three.js remains the interactive viewport and tessellation display layer. Feature graph replay remains in `cadFeatureGraph.ts`; topology lineage remains in `persistentTopology.ts`.

No Sketch solver rewrite, CAD viewport replacement, OCCT runtime replacement, or project-schema reset was performed.

## Audit findings

1. **Native curve loss at the Sketch-to-OCCT boundary.** The worker already supported circle, ellipse, circular arc and weighted/non-uniform B-spline profiles, but the Sketch UI converted arcs and splines into 96-point polylines before sending both Extrude/Revolve and Loft requests. This made the exact kernel operate on sampled approximations rather than the user's source curves.
2. **Sketch dependencies were implicit.** Feature records carried a source sketch ID inside free-form parameters, but the Feature graph did not validate the source sketch, record its revision, or surface stale Sketch-to-solid relationships in the tree.
3. **Transient topology indices were used for edits.** Fillet/Chamfer and Shell selected edges/faces by their current array index. Although OCCT operation-history lineage and persistent names were already generated, the UI and replay path did not use those identities for selection.
4. **Solid output validation was incomplete.** The worker checked general OCCT shape validity, but the sketch/loft/sweep/primitive path did not explicitly require a closed solid with positive volume before returning a successful solid result.
5. **Existing topology and feature capabilities are real but not universal.** The browser fixture already covers B-rep round trips, Boolean, Fillet, Shell, Loft, chained feature operations and topology history. Operation-specific coverage and imported/manufacturer model provenance still need expansion.

## Implemented corrections

- Sketch-to-solid and Loft requests now send original Sketch entities to OCCT. Arc and spline entities are no longer downgraded to sampled polylines at the kernel boundary. Sampling remains available for viewport display and compatibility envelopes only.
- The Sketch UI accepts both the legacy array-of-points spline format and an explicit rational NURBS object containing control points, degree, knot vector, and positive weights.
- Each Sketch now has a backwards-compatible per-Sketch revision. Editing its geometry or constraints increments that Sketch revision; unrelated Sketches retain their revision.
- New Feature records persist source Sketch IDs and the exact source Sketch revisions used to create the result. Loft records track every section Sketch.
- Feature graph preflight now reports missing source Sketches and blocks recompute if a required Sketch is absent. It detects Sketch revisions newer than the last successful feature replay and the Feature Tree displays the source Sketch and stale state.
- A successful feature replay refreshes the recorded source Sketch revisions. A failed or stale replay does not commit the staged parts.
- Fillet/Chamfer and Shell can select a face or edge by persistent topology ID. The current OCCT index is resolved from the selected input B-rep at execution/replay time. Unresolved or missing IDs are rejected; the code does not silently substitute a different edge or face. Legacy index input remains available only for parts without persistent topology metadata.
- Solid-producing OCCT operations now require at least one valid solid and a finite positive volume before returning a successful solid result.
- Direct Sketch, Loft, Pattern, Shell, Fillet and Chamfer operations compare the captured project revision before applying asynchronous Worker results. A result computed from an older project revision is discarded.
- Sketch profile preflight validates the work plane, offset, unique closed-loop IDs, finite coordinates, positive curve radii, valid face area, and positive extrusion/revolution parameters. A single outer profile with multiple contained, non-overlapping holes is supported; disjoint outer loops and nested/overlapping holes are rejected with explicit diagnostics instead of being silently treated as holes.

## Regression coverage added

- Real browser/OCCT fixtures build an extruded circle, a native circular-arc D-profile, a weighted rational quadratic NURBS quarter-circle arc closed by its chord, and a square profile with a contained circular hole. Each is checked against its independently calculated volume and must return a valid solid.
- A separate fixture verifies that disjoint outer profiles are rejected with a clear diagnostic.
- The browser suite now exercises the complete Feature graph → OCCT executor → Worker path, edits the source Sketch, verifies stale dependency detection, rebuilds the exact solid from the changed radius, and confirms that the source revision is refreshed only after successful replay.
- Unit tests cover source Sketch registration, per-Sketch revision increments, stale dependency detection, missing Sketch blocking, and provenance refresh after replay.
- Interactive OCCT operations are guarded against stale project revisions before adding generated geometry.
- Persistent topology tests verify stable ID-to-current-index resolution and that unresolved identities are never mapped by hash or stale array position.
- Existing Sketch solver, Feature graph rollback, persistent topology, OCCT integration and assembly tests remain in the test suite.

## Remaining work before this phase can be accepted as complete

- Add explicit geometric tests for self-intersections, loop orientation, tangent/near-touching hole boundaries, and duplicate/zero-length edges. Disjoint outer loops and nested/overlapping holes are now explicitly rejected rather than interpreted as holes.
- Expand real OCCT replay fixtures across Sketch edits followed by Revolve, Boolean, Fillet/Chamfer, Shell, Pattern, Sweep and Loft, including rollback and persistent-name split/merge cases. The full Sketch → Extrude replay/edit/rebuild path is now covered.
- Complete persistent-ID selection for every topology-dependent command and connect viewport picking to stable face/edge identities; the current increment covers the existing Fillet/Chamfer and Shell selectors.
- Validate STEP/IGES import/export interoperability against independent CAD readers, unit conversion, assemblies, and repeated save/load. Existing browser fixture evidence is not a substitute for independent CAD application validation.
- Extend feature provenance to imported files and manufacturer part sources. A geometrically valid B-rep is not automatically a manufacturer-verified part.
- Preserve explicit distinctions between exact B-rep, tessellated display mesh, and conceptual/estimated envelope geometry in downstream BOM and drawings.

## Acceptance and engineering claims

This increment improves the native Sketch-to-OCCT path and Feature dependency traceability; it does not claim complete parity with FreeCAD, certified elevator design, or universal exact topology persistence. The current OCCT worker is a geometry/topology kernel, not a substitute for structural, safety, or mechanical design approval.

## APK policy

The Android APK workflow remains manual-only. No APK is built for ordinary design commits. One signed release APK and physical-device validation are deferred until the complete design workflow and its required CI/OCCT gates are accepted.
