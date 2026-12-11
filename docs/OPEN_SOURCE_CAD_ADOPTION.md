# Open-source CAD/BIM adoption in IlianaLift

## Integration policy

IlianaLift remains the primary application and project model. OCCT is the authoritative exact-geometry kernel; Three.js remains the interactive viewport. External desktop CAD applications are references or interchange targets, not replacements for the current browser workspace. No source code was copied wholesale from ToubkalCAD, FreeCAD, SolidCraft or Chamfera in this implementation. Their publicly described architecture and feature sets informed the application design; direct code reuse still requires file-level provenance and dependency-license review.

## Implemented in the main workspaces

### Geometry kernel and solid modeling
- OCCT worker runs away from the UI thread and returns B-rep plus tessellated mesh.
- Sketch-based extrusion and revolution, multi-loop profiles with holes, ellipse profiles, multi-section loft with nested loops, and path sweep.
- Primitive box/cylinder creation, Boolean cut/fuse/common, a Hole Wizard for cylindrical blind/through holes and counterbores, fillet, chamfer, shell, offset, linear/circular patterns, translate/rotate/mirror/scale.
- STEP AP242 import/export through XCAF with assembly names, component placements and colors; BREP import/export, STL export, multi-part STEP assembly and GLB export.
- Shape validation, volume, area, center of mass, inertia tensor, bounding box, topology counts, face/edge hashes, ordered OCCT evolution maps for supported operations and mesh face-group metadata.
- OCCT hidden-line removal multi-view SVG generation for B-rep assemblies.
- Three.js remains the viewport; legacy custom geometry remains available as a fallback.

### Sketch and constraints
- Polyline, circle and ellipse entities, plane offsets, driving dimensions, closed profiles and sketch-to-solid. DXF import also approximates elliptical and rational spline entities into editable polyline profiles.
- Horizontal, vertical, parallel, perpendicular, coincident, concentric, equal, tangent, distance, radius, angle, horizontal/vertical distance, midpoint and point-on-line relations.
- Sketch constraint solving continues to use IlianaLift's numerical solver; it is not the full PlaneGCS solver and does not yet cover every geometric constraint or arbitrary curve entity.

### Assembly and project history
- Fixed, revolute, slider, distance, cylindrical, screw, gear, belt, planar and ball joint types.
- Numerical nonlinear pose solver now evaluates all supplied joint equations together, permits cyclic joint graphs and multiple constraints per component, anchors the first part, and reports residual, iteration count, numerical Jacobian rank and estimated remaining DOF. This is a source-level implementation and has not been numerically validated against reference mechanisms.
- Sweep-and-prune broadphase for collision candidates before detailed mesh/BVH checks.
- Persisted feature records with source-part lineage, feature suppression, editable labels, deletion and a bounded 30-step in-session undo/redo history. A versioned native project archive exports/restores parameters, sketches, assemblies, feature records, design reviews and B-rep strings.
- A feature dependency graph and topological ordering helper are present. Recompute now starts from the complete derived project model, checks dependency/input availability, validates feature outputs and rolls back to the original part set if an executor fails. The application still needs an operation-specific OCCT executor wired to the full feature history and UI.

### Engineering and product configuration
- Expanded elevator and escalator component categories, with editable envelope dimensions and manufacturer, part-number, source, certification, density and procurement-cost fields.
- Multi-elevator and multi-escalator layout configurator for repeated equipment envelopes.
- Preliminary engineering screens for elevator rope/load/traction/power/braking and simplified up-peak traffic estimates, plus escalator drive/step/handrail and passenger-throughput estimates. These are engineering screening calculations with explicit assumptions, not a standards-compliance or safety certification engine.

### Interchange and downstream tools
- DXF import for LINE, CIRCLE, ARC, LWPOLYLINE, ELLIPSE and SPLINE; curved entities are approximated into editable polyline samples on import. STEP/XCAF import preserves product names, colors, nested assembly structure and instance placements.
- DXF plan/elevation envelope export, drawing SVG export and browser print-to-PDF workflow.
- IFC4 import through web-ifc geometry streaming and IFC4 faceted-mesh export with spatial structure and IlianaLift part properties, including manufacturer evidence state, document title/revision/date and reviewer metadata when present. The export preserves the declared verification state; it does not independently certify supplier data.
- Grouped BOM CSV with quantities, supplier/certification metadata, estimated mass and extended unit-cost totals; OBJ mesh export, URDF assembly skeleton export and Modelica starter templates.
- Project-level design assurance checklist for recording standard references, editions, evidence links, notes and review status; it is a document-control aid, not a compliance certificate.
- STEP and BREP remain the exact-geometry exchange paths; IFC export is tessellated BIM geometry, not an exact B-rep exchange.

## Open-source projects used as design references

- ToubkalCAD: browser parametric CAD architecture and feature-history workflow.
- FreeCAD: Sketcher, feature tree and assembly workbench concepts.
- SolidCraft and Chamfera: feature coverage, assembly and modern CAD data-flow ideas.
- OCCT: exact B-rep geometry, topology, Boolean and STEP.
- web-ifc: IFC model geometry streaming in browser/WASM.
- CadQuery/build123d: parametric Python/OCCT automation concepts.
- dxf-parser/ezdxf: DXF interchange coverage concepts.
- Manifold: robust mesh Boolean alternative for preview-oriented workflows; not selected as the authoritative kernel because IlianaLift already uses OCCT B-rep.
- OpenModelica: system-dynamics simulation target; the current output is a starter .mo file, not a running simulation engine.

## Known engineering gaps

The following are intentionally not represented as complete:
- Persistent topological naming across arbitrary edits and robust face/edge picking directly in the viewport. Evolution maps are retained for operations that expose OCCT history, but patterns/imports and all operation sequences are not yet fully remapped into persistent user-facing names.
- Full OCAF document persistence and operation-specific feature recomputation for every operation; the current feature recompute service requires an OCCT operation executor.
- Reference-mechanism validation, robust treatment of singular configurations and redundant constraints, and motion simulation. The current assembly solver uses a numerical least-squares approximation and must not be treated as an engineering-certified mechanism solver.
- Exact arc/spline/ellipse constraint solver coverage and full industrial sketch workbench.
- Fully dimensioned manufacturing drawing sheets, native DWG authoring, full annotation standards and HLR-to-DXF conversion. HLR currently exports multi-view SVG for B-rep assemblies.
- Complete IFC LOD/LOI authoring, XDE assembly metadata round-trip, and manufacturer-certified BIM component libraries.
- Detailed standards-aware elevator/escalator safety verification, certified calculations and supplier-specific design rules. The current traffic outputs are simplified estimates, not a complete traffic simulator.
- Large-model memory/performance profiling and Android-device validation.

## Runtime and release status

Source integration only. No test suite, typecheck, production build, browser session, Android session, STEP round-trip, IFC round-trip, or large-model benchmark was run as requested. CDN-hosted WASM modules and worker source still require production CSP, offline, version pinning, availability and software-notice review. Do not interpret source presence as verified runtime behavior or code compliance.


## Recent source-level extensions (not runtime-validated)

- Cyclic assembly joint graphs are no longer rejected solely because they contain a loop. The pose solver minimizes a combined residual system and reports a numerical Jacobian rank and estimated degrees of freedom.
- Feature recomputation uses a working copy of the complete derived project parts and commits the new part list only when all executed features succeed; an executor failure returns the original part list.
- These additions have not been typechecked, tested against benchmark mechanisms, or run through OCCT/browser workflows. They are implementation work, not validation evidence.


## OCCT feature provenance wiring (source-level)

- OCCT-generated parts now persist the worker operation identifier and its replay parameters alongside the B-rep snapshot and source-part lineage in the project feature record. This distinguishes operations such as Boolean, Hole, Shell, Fillet/Chamfer, Pattern, Loft, Sweep and transforms instead of recording every result as a generic CAD solid.
- Sketch-created OCCT solids retain the source sketch ID and extrusion/revolution parameters. Sweep retains its sketch provenance and path parameters; Loft retains its section sketch IDs.
- The CAD workspace and advanced tools now request the worker source from the immutable GitHub commit that contains the currently integrated OCCT worker, rather than an older pinned worker revision.
- This is provenance and operation-dispatch groundwork; it does not yet provide an end-to-end replay executor or prove that every operation can be reconstructed after edits. Runtime validation was not run.


### OCCT feature replay executor
- A project-level replay executor now rebuilds supported feature outputs from their persisted operation definitions and current source B-reps/sketches: sketch extrusion/revolution, Loft, Sweep, primitive creation, Boolean, Hole, Offset, Fillet/Chamfer, Shell, Pattern and transform operations.
- The Feature Tree exposes an explicit OCCT recompute action. Recompute uses the existing transactional graph service: it stages outputs in memory and applies the new part list only if every active feature succeeds; a failure leaves the prior project parts untouched.
- Older feature records without replay parameters retain their stored B-rep snapshot; they are not falsely represented as regenerated. Full persistent topology remapping and replay for every imported/legacy operation remain later stages.
- This implementation is source-level only and was not typechecked, tested, or run in a browser.

- Editing a sketch that is referenced by an active extrusion/revolution, Sweep or Loft feature now triggers an OCCT dependency-graph recompute in the active CAD workspace. The sketch change is retained with an explicit error notification if a dependent rebuild fails; prior solid outputs are not partially replaced.


### Persistent feature history refinements
- Feature records now carry an explicit record version and are no longer silently truncated after 500 additions. Removed operations remain visible in the history tree instead of disappearing from the UI.
- Recompute preserves legacy or non-OCCT part snapshots when no replay executor exists for their operation; supported OCCT operations still rebuild from their saved definitions. This avoids treating ordinary library parts as failed OCCT features.


### Persistent topology names
- OCCT extraction now records face, edge and vertex hash sets. A per-part topology-name registry preserves stable IDs for subshapes whose hashes survive a rebuild and records unmatched/retired names explicitly rather than silently reassigning an old face or edge reference.
- The current registry is conservative: hash-preserving identity is retained; changed hashes are marked unresolved and receive new IDs. This is not yet a full topological naming solution across arbitrary edits, split/merge operations or ambiguous symmetric geometry. OCCT evolution maps remain stored for a later lineage-aware resolver.


### Sketch constraint solver extensions
- The numerical Sketch solver now supports a fixed-geometry constraint that captures the selected entity's current point/radius state, plus point-on-ellipse constraints. The UI exposes both relations in the active Sketch panel.
- The solver remains a custom numerical least-squares implementation, not a complete industrial Sketcher/PlaneGCS replacement. Arc/spline geometry, segment-level subelement constraints, robust branch selection and benchmark validation remain outstanding.


### Assembly motion driver
- The assembly solver now supports a driven revolute coordinate in addition to the existing slider and screw parameters. A frame-based motion sampler solves a sequence of poses from a selected revolute/slider/screw joint and reports convergence diagnostics per frame.
- The active CAD workspace exposes driver range, frame count and a frame scrubber that applies the selected solved pose to the project model. This is a numerical kinematic preview, not a dynamic simulation with mass, inertia, friction, motor torque or certified mechanism validation.


### Exact B-rep interference check
- The OCCT worker now accepts an interference-check request and evaluates pairwise B-rep common volumes for OCCT-backed parts. Results distinguish volumetric interference, zero-volume geometric contact and per-pair calculation errors. The UI keeps the mesh/BVH broadphase-style preview and adds an explicit exact-kernel check.
- The exact check is pairwise and capped at 3,000 pairs per request. Parts without stored B-rep geometry are excluded; the result is geometric overlap evidence, not a tolerance/clearance or safety compliance assessment.


### Sketch solver numerical core upgrade
- The active Sketch solver now uses a central-difference Jacobian, scale-aware variable steps, adaptive Levenberg-style damping, pivoted linear solves, and a rank-based degree-of-freedom estimate. The status reports residual, iteration count and redundant scalar equations separately.
- Constraint references can identify polyline segments and individual points instead of treating every polyline as one first-to-last chord. Added point-to-point, horizontal/vertical point distance, point locking, circle/ellipse point-on-curve and ellipse/circle radius relations to the supported 2D entity model.
- This is a more capable in-house numerical solver, not a claim of full parity with a mature geometric constraint solver. Arc and Spline entities have since been added to the sketch data model, but curve constraints and curve-to-kernel conversion remain approximate; Spline sampling is not a true NURBS solver. Robust branch/assembly selection, symbolic solving and validation across degeneracies remain open; no runtime tests or solver benchmarks were run.


### OCCT-backed persistent topology lineage
- The OCCT worker now records indexed unchanged-subshape maps (`subShapesIndexed`) for every operation input, in addition to indexed modified/generated/deleted evolution records. Face/edge/vertex hashes are collected in exact `getSubShapes` order rather than relying on deduplicated hash lists.
- Persistent naming propagates unchanged and modified face/edge identity from OCCT indexed history, records generated/merged/deleted relationships and operation lineage, and uses exact vertex-edge incidence to recover only unambiguous vertex ancestry. Ambiguous or untracked topology is left unresolved rather than silently rebound by a matching hash.
- Feature recomputation supplies source-part topology registries and the previous output registry to the lineage reconciler. This is operation-history-based naming for supported OCCT history paths; imports, history fallbacks, and operations without usable history may still produce unresolved names. No topology round-trip or regression tests were run.


### Native Sketch curve entities and conservative split lineage

- Sketch data now includes first-class circular Arc entities (center, radius, start/end angles) and Spline control-point entities. The numerical solver includes their editable parameters and approximate curve-length dimensions; radius dimensions accept Arc entities. The viewport and DXF export sample these curves as polylines, and OCCT profile/Loft input tessellates them into polyline edges. This is not yet exact OCCT analytic-curve preservation or a full NURBS constraint solver.
- Persistent topology reconciliation now prevents a source face/edge identity from being reused on multiple descendants when OCCT history indicates a split. Split descendants receive distinct generated identities. Cross-dimensional parent links are only consumed directly for a single-step operation; chained operations leave those links unresolved rather than applying stale intermediate indices. This is a conservative source-level safeguard, not proof of correct lineage for all Boolean/Fillet/Shell/Loft combinations.
- No tests, typecheck, build, browser run, or OCCT operation validation was performed.


### Runtime dependency and hosting boundary

The production OCCT worker still imports the pinned `occt-wasm@5.27.0` JavaScript package and WASM binary from jsDelivr; the CAD UI fetches the worker from a commit-pinned jsDelivr GitHub URL. The application source repository contains the worker source but not the generated JS glue or WASM binary. The experimental IFC import path also loads `web-ifc` from jsDelivr. These are external runtime dependencies, not vendored assets. The OCCT self-hosting procedure and required license/asset checks are tracked in `docs/OCCT_ASSET_SELF_HOSTING.md`.
