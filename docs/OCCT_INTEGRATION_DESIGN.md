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

A server-side native OCCT service remains a future alternative if Floot cannot reliably host and load the WASM runtime or if workload size and memory requirements make browser execution unsuitable. No new backend service is proposed at this stage.

## 2. Current IlianaLift baseline

The current active source snapshot is `floot-app/` in the canonical repository. The active application is Floot-native and relies on Floot runtime services; it is not currently a standalone Vite/Node deployment.

The CAD area currently uses:
- React and TypeScript for workspace and interaction UI.
- Three.js for 3D rendering and transform controls.
- `three-mesh-bvh` for accelerated mesh intersection and approximate containment checks.
- `cadKernel.ts` for custom sketch, dimension, mesh, and assembly-related helpers.
- `engineeringProjectModel.tsx` as the shared engineering project model and derivation path.

The existing custom kinematic evaluator is tree-based and does not solve general closed-loop mechanisms. The existing mesh containment logic is approximate and depends on suitable closed meshes. These functions are useful transitional tools, not substitutes for exact B-rep modeling or a general mechanism solver.

The app dependency manifest is `floot-app/static/__dev/dependencies.json`. Its presence does not establish that arbitrary WebAssembly assets, worker bundles, or custom bundler configuration are supported by the Floot runtime. That is a key PoC risk to resolve before adding a package.

## 3. Candidate comparison

| Candidate | Strengths | Risks / gaps | Proposed role |
|---|---|---|---|
| `occt-wasm` | TypeScript API; WebAssembly; worker support; reported coverage for primitives, Boolean operations, sweeps, XCAF assemblies, topology, STEP/STL/glTF/BREP I/O; recent OCCT V8-based package line | Newer integration surface; verify exact release and upstream OCCT commit; validate required operations and memory lifecycle; package/WASM licensing obligations remain | **Primary PoC candidate** |
| `opencascade.js` 1.1.1 | Established browser port and examples; broad generated OCCT bindings | Stable release is old and based on OCCT 7.4.0p1; reported package size is large; a significant portion of generated API may be untested | Compatibility/reference fallback |
| `opencascade.js` beta | Updated documentation and examples; Emscripten-based browser/server support | Beta API is explicitly subject to change; bundler/WASM asset configuration required | Evaluate only if primary candidate fails |
| `occt-import-js` | Focused OCCT-based import of formats such as STEP/IGES/BREP | Import-oriented; not a complete modeling kernel API for creating and editing solids | Possible later import adapter, not primary kernel |
| Native OCCT service | Full native OCCT ecosystem and greater control over memory/compute; browser sends commands and receives tessellated output/files | Requires separately operated service, API, queueing, deployment, security, and Floot integration; more infrastructure than current app | Contingency if WASM is unsuitable |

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

The following is a kernel-neutral design contract, not code ready to import. Concrete signatures may be refined after the selected binding's API and Floot worker constraints are confirmed.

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
- [ ] WASM asset loads successfully in the actual Floot preview/runtime without undocumented manual bundler changes.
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
| Floot does not support required WASM/worker/bundler behavior | Test a minimal isolated PoC before adding the dependency to the main CAD path; retain server-side native service as contingency |
| Large binary or memory pressure on mobile | Measure compressed transfer, initialization, peak memory, and repeated shape lifecycle on Android; lazy-load the kernel only inside CAD workspace |
| API/package churn | Pin exact package and upstream OCCT build; hide implementation behind adapter; upgrade only through a dedicated compatibility review |
| Incorrect unit or coordinate conversion | Use mm internally, explicit conversions, golden geometric fixtures, and independent volume/bounds checks |
| Invalid or unstable Boolean results | Validate every result, preserve last valid revision, surface structured diagnostics |
| WASM heap/shape leaks | Explicit shape ownership and disposal; worker lifecycle tests |
| License non-compliance | Version-specific software bill of materials, notices, source references, replaceable WASM delivery, legal review |
| Overstating kinematic capability | Keep assembly solver separate; require closed-loop convergence and Jacobian-based DOF tests before claiming support |

## 12. Delivery stages

1. **Evaluation only:** pin candidate versions, review API coverage and licensing, confirm Floot runtime constraints. No dependency changes.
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
- **Current state:** design document only. No package installed, no CAD source changed, no database changes, no tests/build/browser checks, and no Floot synchronization performed.
