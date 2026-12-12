# Manufacturer CAD import register

## Purpose and status

This register separates published catalogue data from an actual supplier-native CAD file. A component must remain `catalogue-reference` until a STEP file has been downloaded from the manufacturer or its authorized CAD portal, its origin/revision is recorded, and its imported B-rep has passed dimensional and topology checks. Do not label reconstructed or envelope-only geometry as manufacturer-exact.

## Reference 1 — elevator guide rail

- Manufacturer/brand: Çelikray (Çelikoğlu Demir Çelik)
- Designation: T70/A, Series A cold-drawn guide rail
- Published nominal section: 70 × 65 × 9 mm
- Standard catalogue length: 5,000 mm
- Published section area: 9.40 cm²
- Published mass: 7.38 kg/m (manufacturer table rounds 7.379 kg/m)
- Published section properties: Ixx 40.95 cm⁴, Wxx 9.17 cm³, ixx 2.09 cm; Iyy 18.86 cm⁴, Wyy 5.39 cm³, iyy 1.42 cm.
- Primary manufacturer page: https://www.celikray.com/en/elevator-guide-rails-series-productpage/
- Manufacturer catalogue PDF: https://www.celikogludc.com/wp-content/uploads/2026/04/Celikray-AsansorKilavuz-Raylari.pdf
- Status: `catalogue-reference`; no native STEP file has been acquired into this repository.
- Import acceptance: record exact supplier file name, revision/date, file SHA-256, STEP schema, declared units, and any drawing-specific tolerance. Check imported B-rep validity, solid count, oriented extents against the drawing, section properties where calculable, and STEP re-export/re-import. Do not infer cross-section contour from the nominal 70 × 65 × 9 envelope alone.

## Reference 2 — escalator step chain

- Manufacturer: Hangzhou Donghua Chain Group Co., Ltd.
- Designation: C-13T-14.29
- Published values: pitch 68.40 mm; roller diameter max 32.0 mm; inner plate width 20.6 mm; pin diameter 14.29 mm; pin length 45.0 mm (max 50.85 mm); bush diameters 23.5/28.5 mm; bush length max 40.85 mm; plate depth max 38.5 mm; plate thickness 4.8 mm; step interval 410.4 mm; minimum tensile strength 127.4 kN; average tensile strength 140 kN; mass per step 2.30 kg.
- Authorized CAD portal product listing: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS:TP01005001002002&Product=50-21092015-088647
- Manufacturer specification PDF: https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf
- Status: `catalogue-reference`; TraceParts lists downloadable CAD formats including STEP AP203/AP214/AP242, but the selected native model requires portal account/session and format selection. No model file has been downloaded into this repository.
- Import acceptance: select the exact C-13T-14.29 configuration and document the chain length/number of links chosen in the portal. Validate pitch from consecutive pin/roller axes, roller/pin/bush diameters, plate thickness and width, and step-support interval (6 × pitch). A bounding-box-only test is insufficient for this assembly.

## Import pipeline and provenance requirements

1. Obtain original STEP from the manufacturer or its authorized TraceParts listing; preserve the untouched source file.
2. Record SHA-256, source URL, supplier part number, revision/date, download date, selected configuration, STEP AP schema, and declared length unit.
3. Import through the existing OCCT worker `import-step` path. Confirm the worker's unit conversion and report actual units before comparing dimensions.
4. Save the original STEP and a normalized project copy separately; never overwrite the supplier source.
5. Inspect B-rep validity, solids/shells, topology counts, volume, surface area and axis-aligned bounds.
6. Compare geometry to manufacturer drawing dimensions with tolerances explicitly transcribed from the applicable drawing. Missing tolerances remain unresolved; do not invent them.
7. For the rail, compare the section contour and section properties, not just its bounding envelope. For the chain, inspect repeated link topology and measure pitch/diameters/plate features from the imported geometry.
8. Keep the record in `pending-review` until a human engineering review signs off.

The shared validator `src/engineering/manufacturerCadValidation.ts` checks a supplied imported B-rep envelope against explicit millimetre dimensions/tolerances. Its unit tests validate the comparison logic only; they are not evidence that either supplier STEP has been imported.

## Feature Graph → OCCT execution

The active workbench already invokes `recomputeEngineeringFeatureGraph(project, createOcctFeatureExecutor(project))`. The OCCT executor sends each ordered feature to the browser worker and feeds the resulting B-rep into downstream features. A new Playwright regression in `tests/occt/occt-wasm.integration.spec.mjs` exercises a two-feature Transform → Fillet chain through this exact production executor and checks output B-rep, volume, and topology evolution.

This integration fixture is still a controlled box model, not an elevator rail or escalator chain. It proves the production graph/executor path for that supported chain only. More operation combinations, sketch-driven dependencies, project save/reload, suppression, topology split/merge, and rollback under real OCCT failures remain separate acceptance cases.
