# OCCT Integration Design for IlianaLift

**Status:** Architecture proposal — evaluation and proof-of-concept required  
**Date:** 2026-12-10  
**Canonical source:** `emanshahbaz405-gif/IlianaLift`, branch `main`  
**Scope:** CAD kernel integration only. This document does not authorize dependency installation, production deployment, or replacement of the current CAD implementation.

## 1. Executive decision

IlianaLift should introduce an adapter boundary between engineering workflows and the geometric kernel. Three.js remains the interactive viewport, camera, selection, and visualization layer. Open CASCADE Technology (OCCT) becomes the candidate authoritative kernel for exact boundary-representation (B-rep) geometry, topology validation, Boolean operations, and neutral CAD exchange.

The current Three.js geometry and custom CAD helpers remain in place as the fallback and transition path. They must not be deleted until the OCCT proof of concept (PoC) passes the acceptance criteria in this document.

**Preferred evaluation candidate:** `occt-wasm`, a TypeScript-facing WebAssembly distribution of OCCT. It appears more promising for the current browser-oriented React/Three.js application than the older `opencascade.js` stable release. This is a candidate, not an approved production dependency. Its exact package version, upstream source commit, API coverage, browser compatibility, binary delivery, license notices, and maintenance must be pinned and reviewed before adoption.

**Fallback candidate:** `opencascade.js`. Its established examples and broad generated bindings are useful references, but its stable 1.1.1 release is based on an older OCCT generation; its newer beta documentation explicitly warns that the API is changing. It should not be selected solely because it is the best-known browser port.

A server-side native OCCT service remains a future alternative if the browser Worker/WASM runtime proves unsuitable or if workload size and memory requirements make browser execution unsuitable. No new backend service is proposed at this stage.

## 2. Current IlianaLift baseline

Historical baseline at the time of the original proposal: the Floot source snapshot was used for the initial PoC. Current repository baseline (2026-12-11): the React + TypeScript/Vite application in `engineering-app/` is the active frontend source and its CAD worker is `engineering-app/public/workers/occt-cad-worker.js`; the backend source is `cloudflare/worker/` with Cloudflare D1. `floot-app/` is retained as a historical capability/reference snapshot, not the current active application.

The CAD area currently uses:
- React and TypeScript for workspace and interaction UI.
- Three.js for 3D rendering and transform controls.
- `three-mesh-bvh` for accelerated mesh intersection and approximate containment checks.
- `cadKernel.ts` for custom sketch, dimension, mesh, and assembly-related helpers.
- `engineeringProjectModel.tsx` as the shared engineering project model and derivation path.

The existing custom kinematic evaluator is tree-based and does not solve general closed-loop mechanisms. The existing mesh containment logic is approximate and depends on suitable closed meshes. These functions are useful transitional tools, not substitutes for exact B-rep modeling or a general mechanism solver.

The active frontend dependency manifest is `engineering-app/package.json`. The CAD worker currently imports `occt-wasm@5.27.0` and its WASM from jsDelivr. The worker source is tracked in GitHub, but the paired glue/WASM assets are not self-hosted in the repository. Hosting and delivery constraints must be evaluated against the actual deployment target for `engineering-app`, not inferred from the historical Floot PoC.

## 3. Candidate comparison

| Candidate | Strengths | Risks / gaps | Proposed role |
|---|---|---|---|
| `occt-wasm` | TypeScript API; WebAssembly; worker support; reported coverage for primitives, Boolean operations, sweeps, XCAF assemblies, topology, STEP/STL/glTF/BREP I/O; recent OCCT V8-based package line | Newer integration surface; verify exact release and upstream OCCT commit; validate required operations and memory lifecycle; package/WASM licensing obligations remain | **Primary PoC candidate** |
| `opencascade.js` 1.1.1 | Established browser port and examples; broad generated OCCT bindings | Stable release is old and based on OCCT 7.4.0p1; reported package size is large; a significant portion of generated API may be untested | Compatibility/reference fallback |
| `opencascade.js` beta | Updated documentation and examples; Emscripten-based browser/server support | Beta API is explicitly subject to change; bundler/WASM asset configuration required | Evaluate only if primary candidate fails |
| `occt-import-js` | Focused OCCT-based import of formats such as STEP/IGES/BREP | Import-oriented; not a complete modeling kernel API for creating and editing solids | Possible later import adapter, not primary kernel |
| Native OCCT service | Full native OCCT ecosystem and greater control over memory/compute; browser sends commands and receives tessellated output/files | Requires separately operated service, API, queueing, deployment, security, and Cloudflare/React application integration; more infrastructure than current app | Contingency if WASM is unsuitable |

The comparison is based on upstream project documentation and package information available on the design date. Package claims are not acceptance evidence; they must be reproduced against a pinned release.

### Candidate references

- OCCT source: https://github.com/Open-Cascade-SAS/OCCT
- OCCT licensing: https://dev.opencascade.org/resources/licensing
- OpenCascade.js: https://github.com/donalffons/opencascade.js
- OpenCascade.js documentation: https://ocjs.org/docs/about
- OpenCascade.js bundler guidance: https://ocjs.org/docs/getting-started/configure-bundler
- occt-wasm package: https://www.npmjs.com/package/occt-wasm
- occt-wasm source: https://github.com/andymai/occt-wasm
- occt-import-js source: https://github.com/kovacsv/occt-import-js

## 4. Target architecture

```text
React CAD workspaces
        |
        v
Engineering project model (versioned, unit-aware)
        |
        +--------------------------+
        |                          |
        v                          v
Parametric feature/history     Assembly constraint model
        |                          |
        v                          v
CadKernelAdapter              AssemblySolverAdapter
        |
        v
OCCT WASM runtime (isolated Web Worker)
        |
        +--> B-rep solids / topology / Boolean operations
        +--> validation and geometric properties
        +--> tessellation / GLB or mesh payload
        +--> STEP and BREP exchange
        |
        v
Three.js viewport (display mesh only)
```

### Responsibilities

**Engineering project model**
- Remains the canonical owner of equipment parameters, units, part identity, feature history, sketches, dimensions, and assembly definitions.
- Stores serializable feature inputs and kernel-neutral references.
- Never persists runtime pointers, WASM heap offsets, or transient shape handles.

**CadKernelAdapter**
- Provides a stable TypeScript contract independent of a particular OCCT binding.
- Converts kernel-neutral sketch/profile definitions into OCCT operations.
- Owns kernel initialization, worker messaging, shape-handle lifetime, error translation, tessellation, and exchange I/O.
- Does not own React state or UI components.

**OCCT runtime**
- Owns exact B-rep geometry and topology operations.
- Performs profile/wire/face construction, extrusion/revolution, Boolean operations, shape validity checks, geometric properties, and supported exchange operations.
- Runs outside the UI thread where the runtime permits it.

**Three.js**
- Continues to own viewport rendering, camera/orbit controls, highlighting, selection, and visual gizmos.
- Receives tessellated display geometry from the adapter.
- A Three.js BufferGeometry is a visualization result, not the authoritative engineering solid.

**AssemblySolverAdapter**
- Is deliberately separate from OCCT geometry operations.
- Later provides joint equations, loop-closure solving, degrees-of-freedom analysis, residuals, and diagnostics.
- May use OCCT geometry to evaluate placements and clearances, but must not assume OCCT itself solves mechanism kinematics.

## 5. Proposed TypeScript adapter contract

The following is a kernel-neutral design contract, not code ready to import. Concrete signatures may be refined after the selected binding's API and browser Worker and deployment constraints are confirmed.

```ts
export type CadKernelCapabilities = {
  exactBRep: boolean;
  booleanOperations: boolean;
  shapeValidation: boolean;
  tessellation: boolean;
  stepImport: boolean;
  stepExport: boolean;
  brepImport: boolean;
  brepExport: boolean;
  assemblyTopology: boolean;
};

export type CadKernelShapeRef = {
  id: string;                 // adapter-owned, session-scoped opaque ID
  documentId: string;
  revision: number;
};

export type CadKernelError = {
  code: string;
  message: string;
  operation?: string;
  entityIds?: string[];
  recoverable: boolean;
};

export type CadProfile = {
  plane: "XY" | "XZ" | "YZ";
  units: "mm";
  loops: Array<Array<{ x: number; y: number }>>;
};

export type CadTessellation = {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  units: "mm";
  sourceRevision: number;
};

export interface CadKernelAdapter {
  initialize(): Promise<CadKernelCapabilities>;
  createExtrusion(
    profile: CadProfile,
    depthMm: number
  ): Promise<CadKernelShapeRef>;
  booleanOperation(
    operation: "union" | "subtract" | "intersect",
    left: CadKernelShapeRef,
    right: CadKernelShapeRef
  ): Promise<CadKernelShapeRef>;
  validateShape(
    shape: CadKernelShapeRef
  ): Promise<{ valid: boolean; issues: CadKernelError[] }>;
  getProperties(
    shape: CadKernelShapeRef
  ): Promise<{ volumeMm3?: number; surfaceAreaMm2?: number; centerOfMassMm?: [number, number, number] }>;
  tessellate(
    shape: CadKernelShapeRef,
    linearDeflectionMm: number,
    angularDeflectionRad: number
  ): Promise<CadTessellation>;
  exportStep(shape: CadKernelShapeRef): Promise<Blob>;
  releaseShape(shape: CadKernelShapeRef): Promise<void>;
  dispose(): Promise<void>;
}
```

Contract rules:
- All engineering inputs and returned geometric properties use millimetres and derived units (mm², mm³). Conversion at import/export boundaries must be explicit.
- Coordinate system is right-handed and documented. Axis and sketch-plane conventions must match the existing engineering model or be converted explicitly.
- Shape references are opaque, session-scoped IDs. They are invalid after kernel disposal or document reset.
- Every asynchronous operation returns structured errors; raw WASM exceptions must not leak into UI state.
- Long-running operations execute in a worker where supported. UI receives progress and cancellation where feasible.
- Shape and document lifetime is explicit. No shape is silently retained forever.
- Adapter reports capabilities at runtime; UI must not expose unsupported actions.
- Tessellation is generated from a validated shape and carries the source revision so stale results can be discarded.
- Persist feature parameters and serializable exchange artifacts, not in-memory handles.

## 6. Data model and migration strategy

Do not replace the existing project schema wholesale. Add a versioned, optional kernel metadata layer after the PoC succeeds.

Proposed conceptual fields:
- `kernelProvider`: provider identifier, for example `occt-wasm`.
- `kernelVersion`: pinned adapter/package and OCCT build identity.
- `documentRevision`: monotonically increasing geometry revision.
- `features[]`: stable feature IDs, operation type, input references, parameters, and dependency order.
- `shapeArtifacts[]`: optional BREP/STEP artifact metadata and content hashes; actual file bytes belong in supported file storage, not large JSONB fields.
- `sourceSketchId` and `sourceFeatureId`: stable provenance references.
- `unitSystem`: explicitly `mm` for the engineering kernel baseline.

Migration principles:
1. Existing schema v2 projects remain readable.
2. Kernel metadata is optional until a project is explicitly migrated.
3. Existing Three.js geometry remains available as fallback during transition.
4. A kernel build failure must not corrupt or overwrite the last saved valid project.
5. A project revision is committed only after the new shape passes validity checks.
6. No database migration is part of the PoC unless a later implementation proves it necessary and is separately reviewed.

## 7. Sketch-to-solid and feature regeneration

Initial feature pipeline:
1. Read a saved sketch and its driving dimensions from the engineering model.
2. Convert sketch coordinates to the documented kernel coordinate system.
3. Validate that each profile loop is closed, non-self-intersecting, consistently oriented, and free of invalid zero-length edges.
4. Build a planar face from the profile.
5. Create an extrusion or revolution with explicit units and axis.
6. Run OCCT shape validity checks.
7. Compute volume and bounding box; reject non-finite or zero-volume results where a solid is expected.
8. Tessellate the valid shape for Three.js.
9. Update the derived display mesh only if the feature revision is still current.
10. Preserve the previous valid result if any step fails.

Later features may include fillet/chamfer, loft, sweep, shell, draft, patterns, and robust feature dependency recomputation. They are not part of the first PoC.

## 8. Assembly and closed-loop kinematics

OCCT is the geometry/topology kernel, not the complete mechanical constraint solver. The assembly solver remains a separate domain subsystem.

Future assembly solver requirements:
- Fixed, revolute, slider, cylindrical, planar, distance, and gear/coupler constraints as justified by elevator and escalator mechanisms.
- Constraint graph with grounded components and explicit joint frames.
- Closed-loop equations and nonlinear residual minimization.
- Jacobian/rank-based degrees-of-freedom analysis, not a count of joint types.
- Deterministic convergence criteria, tolerances, iteration limits, and singularity diagnostics.
- Detection of over-constrained, under-constrained, inconsistent, and disconnected assemblies.
- Collision/clearance checks evaluated against OCCT solids, with broad-phase acceleration and precise narrow-phase checks.
- Mechanism motion tests at representative positions, including near singular configurations.

The first OCCT PoC must not claim to solve closed-loop assemblies. The current tree-based solver remains transitional until a separate solver design and validation stage is approved.

## 9. Proof-of-concept acceptance criteria

The PoC is limited to one sketch-driven solid and one Boolean operation. It is not a production CAD release.

### A. Runtime and integration
- [ ] Selected package and exact version are pinned; upstream OCCT commit/build is identifiable.
- [ ] WASM asset loads successfully in the actual React application deployment/runtime without undocumented manual bundler changes.
- [ ] Kernel initialization does not block the React UI; worker execution is demonstrated if supported.
- [ ] No server secrets or user data are embedded in the WASM bundle.
- [ ] WASM download size, cold-start time, peak memory, and repeated-operation memory behavior are measured on desktop and a representative Android device.
- [ ] Worker/runtime disposal and repeated initialization do not leak retained shape objects.

### B. Geometry correctness
- [ ] A closed rectangular profile in mm creates a valid solid extrusion.
- [ ] A second primitive can be subtracted using an OCCT Boolean cut.
- [ ] Result passes OCCT shape validity checks.
- [ ] Volume and bounding dimensions match independently calculated expected values within documented tolerances.
- [ ] Invalid/open/self-intersecting profile inputs fail with actionable diagnostics and do not replace the last valid result.
- [ ] Non-XY sketch planes and axis conversions are either demonstrated or explicitly reported as unsupported.

### C. Visualization and persistence
- [ ] Tessellated output renders in the existing Three.js viewport with correct orientation, scale, and normals.
- [ ] Changing the driving dimension regenerates the solid and updates the viewport from the same feature revision.
- [ ] Stale asynchronous results are discarded.
- [ ] STEP export is imported by an independent CAD viewer or kernel and retains expected solid geometry.
- [ ] Project save/load retains the feature definition and reconstructs the shape without persisting transient WASM handles.

### D. Product and legal readiness
- [ ] Required license texts, copyright notices, source references, and any required offer/source delivery are included.
- [ ] WASM can be replaced by the user where required by the applicable LGPL terms.
- [ ] Third-party notices identify the exact wrapper and OCCT build actually shipped.
- [ ] No production claim is made until geometry, interoperability, security, and performance criteria are reviewed.

**PoC pass rule:** all critical items in A, B, C, and D must pass or have a formally accepted limitation. A package that merely initializes or renders a box does not pass.

## 10. License and distribution checklist

OCCT is distributed under LGPL 2.1 with the Open CASCADE exception. The JavaScript/TypeScript wrapper may have its own license, separate from the compiled OCCT WebAssembly component. Review the exact release artifacts, not just the repository's top-level license.

Before distribution:
- Record exact package version, source tag/commit, OCCT version, and build flags.
- Preserve all license and copyright notices shipped with the package.
- Include required license texts and a clear source location for the exact corresponding source/build.
- Review whether the application distribution permits users to replace or relink the LGPL component. A separately loaded WASM URL may help, but this must be verified against the actual delivery design and applicable license terms.
- Review modifications, if any, to the wrapper or OCCT build and provide corresponding source where required.
- Do not assume the wrapper's MIT/Apache license changes the license of the compiled OCCT component.
- Obtain legal review before commercial release if the distribution model or source-delivery obligations are uncertain.

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Floot does not support required WASM/worker/bundler behavior | Test a minimal isolated PoC in the React application's browser Worker before expanding the CAD path; retain a native service as contingency |
| Large binary or memory pressure on mobile | Measure compressed transfer, initialization, peak memory, and repeated shape lifecycle on Android; lazy-load the kernel only inside CAD workspace |
| API/package churn | Pin exact package and upstream OCCT build; hide implementation behind adapter; upgrade only through a dedicated compatibility review |
| Incorrect unit or coordinate conversion | Use mm internally, explicit conversions, golden geometric fixtures, and independent volume/bounds checks |
| Invalid or unstable Boolean results | Validate every result, preserve last valid revision, surface structured diagnostics |
| WASM heap/shape leaks | Explicit shape ownership and disposal; worker lifecycle tests |
| License non-compliance | Version-specific software bill of materials, notices, source references, replaceable WASM delivery, legal review |
| Overstating kinematic capability | Keep assembly solver separate; require closed-loop convergence and Jacobian-based DOF tests before claiming support |

## 12. Delivery stages

1. **Evaluation only:** pin candidate versions, review API coverage and licensing, confirm current browser/deployment constraints. No dependency changes.
2. **Isolated PoC:** load selected WASM package in a small CAD-only integration path; create, validate, tessellate, and export one solid. No production data migration.
3. **Adapter integration:** implement the stable adapter contract and add one sketch-to-solid feature behind a capability flag.
4. **Feature migration:** progressively move extrusion/revolution, Boolean operations, validation, and STEP workflows to OCCT while retaining fallback paths.
5. **Assembly solver:** design and implement closed-loop constraint solving against stable part/feature references.
6. **Production readiness:** interoperability, performance, mobile, security, legal, persistence, and regression review before enabling for users.

## 13. Explicit non-goals for this phase

- Do not remove Three.js or the existing CAD workspace.
- Do not copy the whole FreeCAD application into IlianaLift.
- Do not add a package or binary until evaluation and PoC constraints are satisfied.
- Do not introduce a new native backend service yet.
- Do not rewrite the database schema or migrate existing project records.
- Do not claim industrial/manufacturer-grade engineering validity from a successful geometry PoC.
- Do not enable production STEP workflows or closed-loop assembly solving before acceptance testing.

## 14. Decision log

- **Accepted direction:** OCCT-backed geometry with Three.js visualization.
- **Primary PoC candidate:** `occt-wasm`, pending version/source/license/runtime verification.
- **Fallback:** `opencascade.js`; not selected by default due its older stable baseline and beta uncertainty.
- **Current state:** design document only. This was the pre-integration design state. It was superseded by later source integration described below; the current worker imports `occt-wasm@5.27.0`.


## 15. Practical PoC findings — 2026-12-10

**Outcome: the limited browser integration PoC passed in Floot's hosted preview runtime.** This validates one path for an isolated experiment; it does not yet approve production integration.

### Runtime compatibility evidence

- Floot's backend VM reports Node.js 22.23.4 and V8 12.4.254.21; WebAssembly is available.
- Floot's hosted browser reported HeadlessChrome 156.0.0.0, secure context enabled, and WebAssembly available.
- The actual `occt-wasm@5.27.0` binary was fetched from jsDelivr with HTTP 200 and `application/wasm`; the uncompressed response was 21,517,804 bytes. `WebAssembly.compile` succeeded in the hosted browser.
- The browser reported `crossOriginIsolated=false` and no `SharedArrayBuffer`. The tested package uses a single-threaded kernel instance; moving it into a Worker keeps the geometry operations off the UI thread without requiring shared memory.
- A Worker constructed directly from the cross-origin jsDelivr URL failed with a browser `SecurityError`. Fetching the pinned worker source, wrapping it in a Blob URL, and constructing a module Worker from that Blob succeeded. The module Worker successfully imported the pinned OCCT ESM wrapper and loaded its WASM binary.
- The first cold kernel initialization and geometry run took approximately 24.8 seconds in the hosted browser. With the module and WASM already cached, repeat runs in the prototype completed in approximately 0.2–0.4 seconds. These are observations from the hosted test environment, not mobile-device performance guarantees.

### Geometry proof

The Worker performed the following operations entirely through OCCT:
1. Create a 10 × 20 × 30 mm box (6,000 mm³).
2. Create a 2 × 2 × 30 mm cutter at the same origin (120 mm³ overlap).
3. Execute an exact Boolean cut.
4. Check the resulting B-rep with `isValid`.
5. Calculate volume, tessellate the result, and export STEP.

Observed output:
- Shape validity: `true`.
- Calculated volume: 5,880 mm³; independently expected volume: 5,880 mm³; absolute difference: 0 mm³.
- Tessellation: 20 triangles and 36 vertices.
- STEP output: 22,050 bytes, beginning with the ISO-10303-21 exchange-file header.
- The returned typed arrays were used to create a Three.js BufferGeometry; the preview created a WebGL 2 canvas successfully.
- The Floot dev-only route `/__dev/occt-prototype` displayed the validity, volume, mesh, STEP size, and timing. Its TypeScript check completed cleanly. The repeat button was also exercised successfully.

### Implemented isolated artifacts

- `floot-app/workers/occt-poc-worker.js`: pinned worker-side OCCT experiment.
- `floot-app/pages/__dev.occt-prototype.tsx` and `floot-app/pages/__dev.occt-prototype.module.css`: isolated dev-only preview and Three.js rendering.
- The prototype loads the worker source from a commit-pinned GitHub CDN URL; the Worker imports `occt-wasm@5.27.0` and loads the WASM from a version-pinned jsDelivr URL.
- No `occt-wasm` npm dependency was added to Floot's dependency manifest. No current CAD workspace, CAD kernel, database schema, or production deployment was replaced or modified.

### Remaining limitations before production use

- Only Floot's hosted Chrome 156 environment was exercised. The owner's physical Android device and the actual production browser mix still need a separate check. Upstream package documentation lists Chrome 114+, Safari 17.2+, and Firefox 121+ as verified minimums; treat those as upstream claims until independently checked against target devices.
- The cold-start delay and raw binary size require lazy loading, progress feedback, caching, and real-device memory/network measurements.
- The PoC uses public CDNs. Production should use a controlled, version-pinned asset delivery strategy, integrity/change monitoring, and an explicitly replaceable WASM URL.
- The PoC generates STEP bytes and checks the header/size; it has not yet been round-trip imported by an independent CAD product. STEP interoperability remains unverified.
- No complex profiles, non-XY sketch planes, fillets, lofts, large models, repeated memory-stress runs, or assembly constraints were tested.
- This test does not validate elevator engineering dimensions, manufacturer-specific geometry, closed-loop kinematics, or certified design outputs.
- The worker's direct cross-origin URL was not usable in the tested browser. The Blob-worker approach is the proven workaround in this environment, but its CSP and delivery behavior must be rechecked on the actual owner device and future Floot runtime changes.
- The package's compiled WASM is LGPL-2.1-only WITH OCCT-exception-1.0; the wrapper has its own MIT OR Apache-2.0 license. The exact license texts and source references must accompany any distributed application build, and the delivered WASM must remain replaceable as required.

**Decision after PoC:** proceed to a second, still-isolated stage for profile-driven extrusion/revolution, shape validity diagnostics, independent STEP round-trip validation, and mobile cold-start measurements. Keep the existing CAD implementation as the fallback. Do not yet migrate project persistence or assembly solving.


## 16. First in-workspace OCCT integration — 2026-12-10

The first source integration slice was committed to GitHub. The current repository baseline places the active CAD worker under `engineering-app/public/workers/`; historical Floot PoC paths below document experiments and are not the current runtime path.

### Implemented in the existing CAD source

- The historical Floot PoC worker was followed by the current React application worker at `engineering-app/public/workers/occt-cad-worker.js`, pinned to `occt-wasm@5.27.0`. It builds a face from a closed polyline or circle, extrudes along the selected XY/XZ/YZ sketch plane, validates the resulting OCCT shape, computes volume, tessellates it, and serializes the B-rep.
- Added an explicit **Build solid with OCCT** action to the existing `CadAdvancedTools` Sketch panel. The previous custom Three.js solid-generation action remains available as a separate fallback.
- Extended `EngineeringPart` with optional OCCT B-rep/mesh data. The B-rep, mesh, volume and source sketch feature metadata travel with the existing engineering project model and therefore remain part of the current save/load JSON flow.
- Extended the existing `EngineeringViewport` to render OCCT tessellation through its current Three.js scene, preserving selection, edge display, transforms, camera and the existing renderer. OCCT geometry is preferred when present; otherwise the previous CAD geometry path is retained.
- Connected the feature action in both the elevator and escalator CAD workspaces.

### Current scope and explicit limitations

- The integrated OCCT command currently creates **extruded solids** from one closed polyline or circle. The legacy fallback still provides its existing extrusion/revolution workflow. OCCT revolution, holes/multiple loops, arcs/splines, Boolean editing UI, feature history editing and topology selection are not part of this first slice.
- The worker and WASM are fetched from version/commit-pinned jsDelivr URLs and the Worker is started through a Blob URL to avoid the cross-origin Worker restriction observed in the earlier PoC. Production asset hosting, CSP review, offline behavior and Android device compatibility remain open.
- OCCT mesh arrays and the serialized B-rep are stored in the project's JSON model so the generated solid survives save/load without a live kernel handle. This can increase project JSON size for dense meshes; mesh deflection and persistence size need measurement before large assemblies.
- The current CAD sketch canvas uses its existing 1 drawing-unit = 1 mm convention. This integration preserves that convention but does not independently calibrate it against manufacturer drawings or engineering standards.
- No typecheck, build, browser run, automated test, STEP round-trip, or device test was run for this integration slice. The earlier isolated OCCT PoC evidence does not validate this new in-workspace path.
- No existing Three.js functionality, old CAD geometry generator, project schema version, database schema, Floot runtime, or production deployment was removed or changed.

**Next validation gate:** with explicit authorization, run typecheck/build and a focused browser test for a rectangle and circle on each sketch plane, save/load round-trip, transform/scale behavior, worker failure fallback, and small/large mesh persistence. Do not describe the integrated workflow as verified until that gate passes.


### Integration delivery correction

The CAD action now references the final profile-validation worker revision `64af8dbd99d0aecd6d4016d39de1eb0149835590` rather than the worker's first draft. On successful solid creation, both the elevator and escalator workspaces switch to their existing 3D view so the result is immediately visible in the same Three.js viewport.


### Expanded OCCT integration — source changes recorded on 2026-12-10

The existing in-workspace OCCT path has been extended without removing the custom Three.js fallback:

- Sketch-to-solid now accepts multiple closed sketch loops. The largest loop is treated as the outer boundary and remaining loops are passed to OCCT as inner wires, enabling profile holes in the face used for solid creation.
- The OCCT action now exposes both extrusion and a full 360-degree revolve. The revolve axis is derived from the active sketch plane; the generated B-rep and tessellation are attached to the existing engineering part and rendered in the current viewport.
- The existing CAD workspace now has STEP AP242 import/export (millimetres), BREP import/export, and an OCCT B-rep inspection action reporting validity, volume and solid/shell/face/edge/vertex counts.
- Imported STEP/BREP geometry is added as an editable engineering part with its B-rep cache and render mesh in the central project model. Export is available for the selected OCCT-backed part.
- Topology-count inspection explicitly releases temporary OCCT sub-shape handles to avoid retaining unnecessary kernel objects.

These are source-level integrations only. No build, typecheck, browser test, STEP round-trip, large-model performance run, or Android device validation was performed, as requested. The new UI and worker paths must not be described as runtime-verified until separately authorized validation occurs.

Known boundaries remain: sketch arcs/splines and robust nested-loop containment/orientation workflows are not yet exposed; full feature-history recomputation and persistent topological naming are not yet implemented; STEP import currently materializes a single tessellated CAD part rather than rebuilding a fully editable XCAF assembly tree; and engineering-standard compliance remains a separate domain-validation responsibility.


### Exact Boolean operations in both equipment workspaces

The existing advanced CAD panel now exposes OCCT-backed Cut, Fuse and Common operations. The user selects exactly two OCCT-backed parts in the existing part-selection list; the worker reloads both persisted B-reps, performs the exact OCCT Boolean, validates and tessellates the result, serializes the resulting B-rep, and inserts the new part into the central project model. The same panel is connected to both elevator and escalator workspaces. The original source parts are preserved.

This is source integration only; no runtime validation or Boolean test was run. Robust behavior for non-manifold inputs, disjoint results, very large assemblies and tolerance-sensitive contacts remains unverified.


### Edge finishing operations

The advanced CAD panel now exposes OCCT Fillet and Chamfer operations for one selected OCCT-backed part. The worker resolves a single solid, gathers its edges, applies the requested radius or setback, and returns a new validated/tessellated B-rep part while preserving the original. The numeric value is user-editable in millimetres. This first UI applies the operation to all edges; per-edge selection and variable radii are not yet exposed.

This source change has not been built or executed. OCCT can legitimately reject a requested radius or edge set when local geometry cannot support the blend; such failures are surfaced to the CAD panel rather than silently replaced by approximate geometry.


### Solid shelling

The CAD panel now provides a shell operation for one selected OCCT-backed solid. It removes a chosen face by its OCCT face index and offsets the remaining boundary by the requested wall thickness using OCCT's shell operation. The result is stored as a new B-rep part; the source remains unchanged. This first control uses the kernel's face enumeration order, not a viewport face-picking interaction.


### Reusable solid patterns

Linear and circular pattern commands are now available for one selected OCCT-backed solid. The panel exposes instance count, axis, linear spacing and circular sweep angle; OCCT produces a compound of exact repeated instances, which is stored as a new project part. The original source part remains unchanged. This is a geometry-level pattern operation; editable per-instance assembly constraints and independent instance suppression are not yet part of this slice.


### Multi-section loft and sketch-plane offsets

Sketch records now support a persisted normal offset in millimetres. The active Sketch panel exposes this offset, and the OCCT worker applies it to the correct normal direction for XY, XZ and YZ planes. A new Loft command accepts two or more selected closed sketches as section wires and creates a solid using OCCT's loft operation, with an optional ruled-surface mode. The result is inserted into the current engineering model and shown in the existing Three.js viewport.

The first Loft workflow uses the largest closed loop in each section and does not yet support multiple nested holes per section, guide curves, section matching controls or an interactive 3D section-placement gizmo. Runtime behavior remains unverified because no build or test was run.


## 17. Extended CAD, BIM and engineering tools

The OCCT worker now includes sketch extrusion/revolution, multi-loop and ellipse profiles, multi-section loft with inner-loop subtraction, sweep, primitive solids, Boolean operations, fillet/chamfer (all edges or selected edge index), shell (selected face index), offset, linear/circular patterns, and rigid/scale transforms. It returns shape validity, B-rep, mesh, physical properties, bounding box, topology counts, optional face/edge hashes and face-group metadata.

The main elevator and escalator workspaces now include:
- Feature history tree, source-part lineage, suppression, rename, delete and in-session Undo/Redo.
- Sketch plane offsets, ellipse geometry and additional numerical sketch relations.
- Expanded assembly joint types and improved collision broadphase.
- Supplier-ready generic component envelopes, group layout configurator and preliminary engineering-analysis panel.
- STEP/BREP/STL, IFC4, DXF, SVG/print-to-PDF, OBJ, URDF, BOM CSV and Modelica starter exports/imports as described in docs/OPEN_SOURCE_CAD_ADOPTION.md.

These additions do not imply that every external project has been merged. ToubkalCAD, FreeCAD, SolidCraft and Chamfera remain architecture references; web-ifc is used for browser IFC geometry import. The project still needs a formal dependency/license inventory for CDN-delivered modules.

## 18. Remaining kernel and product work

The current feature tree is an operation log with a dependency-graph utility; it does not yet rebuild all B-reps deterministically after arbitrary parameter edits. Topological hashes are shape-local identifiers and are not a guarantee of persistent naming across recomputes. Face/edge indices are exposed for operation targeting but not yet selected directly by viewport picking. Assembly joints are evaluated in a tree; closed-loop mechanisms are not solved. DXF drawings are envelope-based, IFC output is faceted, and URDF/Modelica are starter exports. Supplier dimensions and certified data must be supplied from actual manufacturer documentation.

No tests, builds, browser tests, Android tests, STEP/IFC round trips or large-assembly benchmarks were run for these changes.


## 19. XCAF assembly exchange, HLR and topology evolution

The worker uses XCAF STEP import to traverse product/assembly labels, compose component placements, and retain part names and colors when inserting imported STEP components into the central project model. XCAF assembly export writes a multi-part STEP AP242 assembly with per-component names and colors; GLB export uses the same XCAF document. Hidden-line removal exports a four-view SVG drawing from the exact B-rep compound.

Supported modeling operations now attach OCCT face/edge evolution maps where the kernel exposes history (extrude, revolve, sweep, loft, Boolean, fillet, chamfer, shell, offset and rigid/scale transforms). The feature tree retains these maps alongside face/edge hashes and mesh face groups. They are operation-level evolution data, not a guarantee of persistent topological names through arbitrary edit sequences.

The package is occt-wasm 5.27.0. Its wrapper/build tooling is MIT OR Apache-2.0 and its compiled WASM is LGPL-2.1-only WITH OCCT-exception-1.0. The WASM is loaded by URL in the browser worker; production must publish the corresponding license texts and source location, and users must retain the ability to replace the LGPL component. The kernel is single-threaded per instance, so heavy operations are kept in a dedicated Worker. IGES is not supported by this build; STEP is the exchange format.

No build, runtime, browser, Android, STEP round-trip, GLB round-trip, or assembly benchmark was run for these source changes.


## 20. Runtime asset delivery and external dependency boundary

The current active worker is approximately 21.8 KiB and is not the OCCT kernel binary. It imports the JavaScript package from `https://cdn.jsdelivr.net/npm/occt-wasm@5.27.0/+esm` and initializes the WASM from the matching jsDelivr package URL. The CAD UI itself fetches the worker from a commit-pinned jsDelivr GitHub URL. The pinned worker blob currently matches the worker tracked on `main`, but both delivery paths remain third-party CDN dependencies.

The repository does not contain the generated Emscripten JavaScript glue or the compiled `.wasm` asset. Upstream documents the module as approximately 4.5 MB Brotli-compressed and supports explicit loading of a separately hosted glue module and WASM URL. Therefore self-hosting requires the paired glue and WASM assets, not merely copying the worker source.

The current upstream 5.27.0 build requires WebAssembly SIMD, tail calls and WebAssembly exceptions. Browser compatibility and Android memory behavior must be included in the eventual acceptance gate. The exact package artifact, file list, checksums, MIME types and license notices must be captured before hosting.

See `docs/OCCT_ASSET_SELF_HOSTING.md` for the asset ownership/cutover procedure and `docs/CAD_KERNEL_VALIDATION_PLAN.md` for the operation-specific acceptance matrix. No runtime, Floot configuration or production asset path was changed by this documentation update.


### Centralized worker entry points

Historical note: the earlier Floot snapshot centralized its worker URLs in `floot-app/helpers/occtRuntime.ts`. In the current React application, the OCCT worker URL is centralized in `engineering-app/src/engineering/occtRuntime.ts` and consumed by `engineering-app/src/engineering/occtFeatureExecutor.ts`. The current worker source lives in `engineering-app/public/workers/occt-cad-worker.js`. The JS/WASM runtime still loads from public CDN URLs; neither worker URL centralization nor committing worker source constitutes self-hosting of the OCCT runtime assets.


## Current architecture reconciliation (2026-12-11)

This document contains historical design and PoC notes from the earlier Floot-based experiment. Those sections remain as historical evidence only and must not be interpreted as the current hosting architecture.

Current source of truth:
- Frontend: `engineering-app/` (React + TypeScript + Vite).
- CAD worker: `engineering-app/public/workers/occt-cad-worker.js`.
- Worker URL helper: `engineering-app/src/engineering/occtRuntime.ts`.
- OCCT feature adapter: `engineering-app/src/engineering/occtFeatureExecutor.ts`.
- Backend: `cloudflare/worker/` and Cloudflare D1; OCCT geometry execution is currently browser Worker/WASM, not a Floot backend service.
- Floot PoC paths under `floot-app/` are retained for historical comparison only.

The current CAD worker source imports `occt-wasm@5.27.0` from jsDelivr and requests the matching WASM from jsDelivr. Self-hosting has not been completed. Do not rely on the historic Floot preview PoC as proof that the current React deployment, current browser matrix, Android devices, or production hosting have been validated.

No new runtime test, deployment, database change or asset migration was performed by this reconciliation. See `docs/OCCT_ASSET_SELF_HOSTING.md` and `docs/ROADMAP.md` for current open gates.
