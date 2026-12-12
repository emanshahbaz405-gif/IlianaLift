# Sketch solver and persistent topology dependency plan

## Baseline and non-rewrite rule

The active implementation is `engineering-app/src/engineering/cadKernel.ts`, with the Sketch UI in `engineering-app/src/components/cad/CadAdvancedTools.tsx`. The active OCCT topology pipeline is in `engineering-app/public/workers/occt-cad-worker.js`, reconciled by `engineering-app/src/engineering/persistentTopology.ts` and invoked by `engineering-app/src/engineering/occtFeatureExecutor.ts`.

Keep the current TypeScript sketch model, numerical least-squares solver, OCCT worker, feature replay executor, and topology registry. Do not replace the viewport, data model, or existing solver wholesale.

## Dependency relationship

1. Sketch entity identity and parameter semantics are upstream inputs to feature replay. A sketch edit changes the profile supplied to extrusion, revolution, sweep, and loft.
2. OCCT builds exact B-rep shapes from those profiles. Each feature operation emits OCCT history maps (unchanged/modified/generated/deleted) plus indexed subshape and incidence data.
3. Persistent topology consumes those operation-history records to map face/edge/vertex identities from source shapes to rebuilt shapes. It must never infer identity solely from a matching hash when history is ambiguous or absent.
4. Therefore the Sketch solver must preserve stable sketch/entity/constraint IDs and deterministic parameter updates. Persistent topology must consume the resulting feature recompute lineage without depending on the numerical solver's internal variable ordering.

The modules should communicate through stable sketch IDs, feature IDs, source-part IDs, B-rep operation history, and topology registry IDs—not through solver variable indices or viewport mesh indices.

## Current gaps observed in source

### Sketch solver
- The active solver already has central-difference Jacobians, scale-aware steps, adaptive Levenberg-style damping, pivoted linear solves, numerical rank/DOF estimates, and basic redundant/inconsistent states.
- Arc and spline entities exist. Arc radius/angle variables exist, and spline control points are solver variables.
- Several curve relations still use tessellated samples. Tangency and curve contact are approximate; spline support is not a complete exact NURBS constraint solver.
- Arc/spline length dimensions have been based on fixed-resolution sampling. Circle/ellipse perimeter dimensions need closed-curve handling.
- Constraint errors are collapsed into residuals; diagnostics need to distinguish invalid references, redundant equations, convergence failures and genuine contradictions.

### Persistent topology
- OCCT history maps and indexed unchanged/modified/generated/deleted relations already exist.
- Split descendants are prevented from sharing one source identity; ambiguous mappings should remain unresolved.
- Multi-operation composition and cross-dimensional incidence recovery exist, but require operation-specific regression fixtures for Boolean, Fillet, Shell, Loft, patterns, import and chained recompute.
- The active UI still needs robust persistent-name selection semantics; registry identity must not be confused with transient mesh face groups or array indices.

## Implementation order

### Slice A — Sketch solver (this branch)
- Add a generic point-on-curve relation for line/polyline, circle, arc, ellipse and spline entities.
- Use exact analytic distance for circle/arc and deterministic bounded curve projection for other supported curve representations.
- Measure Arc length analytically, circle perimeter analytically, ellipse perimeter with a documented approximation, and spline length with convergent adaptive sampling.
- Preserve existing constraint kinds and solver behavior.
- Add regression tests for Arc endpoint projection, spline projection, driving curve dimensions, contradictory constraints and redundant constraints.

### Slice B — Sketch solver validation
- Add per-constraint diagnostics and explicit invalid-reference reporting.
- Add tangent cases for line-circle, line-arc, circle-circle and spline contacts; replace sampled-only tangent residuals incrementally with analytic or locally refined curve calculations.
- Benchmark near-degenerate and over-constrained sketches; document numerical tolerances and supported branches.
- Only expose a constraint as exact when its residual is analytically defined.

### Slice C — Persistent topology hardening
- Build operation-specific fixtures for Boolean cut/fuse/common, Fillet, Shell and Loft, then chain two or more operations and recompute after parameter edits.
- Assert identity continuity, split/merge parent links, retired names, and unresolved ambiguous references.
- Add import/pattern coverage and ensure no stale intermediate indices leak across feature chains.
- Keep conservative unresolved states rather than guessing.

### Slice D — UI and engineering integration
- Bind persistent selection to registry IDs, not transient tessellation indices.
- On sketch edit, stage dependent feature recomputes transactionally; commit only if all active dependent features succeed.
- Surface solver state and per-constraint diagnostics without silently accepting inconsistent or invalid sketches.

## Acceptance criteria for this first solver slice

- Existing solver and sketch entity IDs remain backward compatible.
- Point-on-curve works with fixed Arc and Spline references and preserves their source control geometry within the solver's numerical tolerance.
- Arc and circle driving length dimensions use their exact analytic values.
- Spline length converges as sampling resolution increases and remains deterministic.
- Contradictory constraints remain reported as inconsistent; redundant constraints remain separately identified.
- CI typecheck, unit tests and production build pass. No production deployment is implied by CI success.

## Known limits

- Ellipse perimeter uses Ramanujan's approximation, not a symbolic elliptic integral.
- Spline length and point projection are numerical approximations over the current curve evaluator.
- This slice does not claim full PlaneGCS/FreeCAD Sketcher parity.
- Persistent topology remains a separate follow-up with OCCT operation fixtures; this change does not declare arbitrary Boolean/Fillet/Shell/Loft lineage solved.
