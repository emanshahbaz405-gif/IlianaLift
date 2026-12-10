# Open-source CAD/BIM adoption in IlianaLift

## Integration policy

IlianaLift remains the primary application and project model. OCCT is the authoritative exact-geometry kernel; Three.js remains the interactive viewport. External desktop CAD applications are references or interchange targets, not replacements for the current browser workspace. No source code was copied wholesale from ToubkalCAD, FreeCAD, SolidCraft or Chamfera in this implementation. Their publicly described architecture and feature sets informed the application design; direct code reuse still requires file-level provenance and dependency-license review.

## Implemented in the main workspaces

### Geometry kernel and solid modeling
- OCCT worker runs away from the UI thread and returns B-rep plus tessellated mesh.
- Sketch-based extrusion and revolution, multi-loop profiles with holes, ellipse profiles, multi-section loft with nested loops, and path sweep.
- Primitive box/cylinder creation, Boolean cut/fuse/common, fillet, chamfer, shell, offset, linear/circular patterns, translate/rotate/mirror/scale.
- STEP AP242 import/export through XCAF with assembly names, component placements and colors; BREP import/export, STL export, multi-part STEP assembly and GLB export.
- Shape validation, volume, area, center of mass, inertia tensor, bounding box, topology counts, face/edge hashes, ordered OCCT evolution maps for supported operations and mesh face-group metadata.
- OCCT hidden-line removal multi-view SVG generation for B-rep assemblies.
- Three.js remains the viewport; legacy custom geometry remains available as a fallback.

### Sketch and constraints
- Polyline, circle and ellipse entities, plane offsets, driving dimensions, closed profiles and sketch-to-solid.
- Horizontal, vertical, parallel, perpendicular, coincident, concentric, equal, tangent, distance, radius, angle, horizontal/vertical distance, midpoint and point-on-line relations.
- Sketch constraint solving continues to use IlianaLift's numerical solver; it is not the full PlaneGCS solver and does not yet cover every geometric constraint or arbitrary curve entity.

### Assembly and project history
- Fixed, revolute, slider, distance, cylindrical, screw, gear, belt, planar and ball joint types.
- Sweep-and-prune broadphase for collision candidates before detailed mesh/BVH checks.
- Persisted feature records with source-part lineage, feature suppression, editable labels, deletion and a bounded 30-step in-session undo/redo history.
- A feature dependency graph and topological ordering helper are present. Full deterministic recomputation from every historical operation is not yet connected to the UI; closed-loop assembly solving is also not complete.

### Engineering and product configuration
- Expanded elevator and escalator component categories, with editable envelope dimensions and manufacturer, part-number and source-reference fields.
- Multi-elevator and multi-escalator layout configurator for repeated equipment envelopes.
- Preliminary engineering screens for elevator rope/load/traction/power/braking estimates and escalator drive/step/handrail estimates. These are engineering screening calculations with explicit assumptions, not a standards-compliance or safety certification engine.

### Interchange and downstream tools
- DXF import for LINE, CIRCLE, ARC and LWPOLYLINE; ARC is approximated into a polyline on import. STEP/XCAF import preserves product names, colors, nested assembly structure and instance placements.
- DXF plan/elevation envelope export, drawing SVG export and browser print-to-PDF workflow.
- IFC4 import through web-ifc geometry streaming and IFC4 faceted-mesh export with spatial structure and IlianaLift part properties.
- BOM CSV with manufacturer references, OBJ mesh export, URDF assembly skeleton export and Modelica starter templates.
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
- Full OCAF document persistence, transaction undo/redo, and feature recomputation for every operation.
- Closed-loop assembly constraint solving, full DOF/Jacobian analysis, and motion simulation.
- Exact arc/spline/ellipse constraint solver coverage and full industrial sketch workbench.
- Fully dimensioned manufacturing drawing sheets, native DWG authoring, full annotation standards and HLR-to-DXF conversion. HLR currently exports multi-view SVG for B-rep assemblies.
- Complete IFC LOD/LOI authoring, XDE assembly metadata round-trip, and manufacturer-certified BIM component libraries.
- Traffic analysis, standards-aware elevator/escalator safety verification, certified calculations and supplier-specific design rules.
- Large-model memory/performance profiling and Android-device validation.

## Runtime and release status

Source integration only. No test suite, typecheck, production build, browser session, Android session, STEP round-trip, IFC round-trip, or large-model benchmark was run as requested. CDN-hosted WASM modules and worker source still require production CSP, offline, version pinning, availability and software-notice review. Do not interpret source presence as verified runtime behavior or code compliance.
