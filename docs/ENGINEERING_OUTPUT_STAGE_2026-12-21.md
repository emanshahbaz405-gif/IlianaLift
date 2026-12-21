# Engineering outputs — audit and implementation

Date: 2026-12-21
Branch: `main`

## Existing outputs retained

- DXF plan/elevation envelope drawings with labels and overall dimensions.
- Project-generated plan, elevation and isometric SVG views.
- OCCT hidden-line removal (HLR) multi-view SVG for B-rep-backed geometry.
- STEP AP242/XCAF assembly, individual STEP, BREP, STL and GLB.
- IFC4 tessellated BIM export with part properties and manufacturer evidence metadata.
- BOM CSV with grouped quantities, source/certification metadata, estimated mass and cost extensions.
- Project archive JSON, OBJ, URDF skeleton and Modelica starter template.

## Added in this stage

- A printable multi-view drawing sheet combining plan, elevation and isometric SVG, with project name, equipment type, model revision, date, units and an explicit manufacturing-use limitation note. It can be opened in a browser and printed/saved as PDF.
- A printable HTML engineering calculation report with model revision, calculation metrics, input values and evidence states, warnings, assumptions, and an explicit non-certification disclaimer. The report can be printed/saved as PDF.
- Regression tests cover the report contents and escaping, drawing-sheet metadata and warning, DXF envelope labels/dimensions, BOM grouping and volume-basis labels, OBJ placement and IFC placement.

## Output semantics and known limitations

- DXF plan/elevation exports are projected component envelopes with overall dimensions; they are not full detail or manufacturing drawings.
- The multi-view HLR output is an exact-kernel visibility drawing of available B-rep geometry, but it does not yet provide a complete manufacturing drawing sheet with GD&T, fit callouts, weld symbols, surface finish, full dimension chains or all applicable drawing-standard annotations.
- The drawing sheet uses project-generated SVG views; it does not generate native DWG authoring.
- BOM exact volume is used when a valid OCCT B-rep volume is available. Otherwise the volume basis is explicitly labeled as a bounding-box estimate. Mass remains estimated unless verified density and actual geometry are available.
- Different source evidence, manufacturer identifiers, dimensions, costs and procurement metadata remain distinct BOM groups. The export does not infer a reason for differing prices; the source/evidence columns are the traceability basis.
- STEP/BREP remain the exact-geometry interchange formats. IFC4 is tessellated BIM geometry and is not an exact B-rep exchange.
- The Modelica output is a starter template, not a validated dynamic simulation.

## Release verification

On the latest implementation commit, GitHub Actions completed successfully:
- IlianaLift CI
- Core Quality / TypeScript / unit tests
- OCCT exact contact
- OCCT WebAssembly integration

APK generation remains intentionally deferred. The signed release APK and device validation are planned once all design, assembly, calculations, source-backed parts and engineering outputs are complete.
