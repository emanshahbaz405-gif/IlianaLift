# Sketch Singularity and Feature Rebuild Reference Matrix

## Purpose

This reference layer supplements the Stage 5 Sketch solver and OCCT persistent-topology integration. It is a regression baseline, not a claim of commercial CAD parity or industrial certification.

## Sketch reference cases

The test fixture `engineering-app/tests/sketchSingularityReference.test.ts` contains deterministic two-point line cases. All expected values are derived from the active variable model and finite-difference constraint Jacobian, not from solver convergence labels alone.

| Case | Expected Jacobian rank | Variables | DOF | Expected classification |
|---|---:|---:|---:|---|
| Independent length + X span, 0.1 mm rise | 2 | 4 | 2 | regular |
| Nearly parallel length + X-span gradients, 0.0001 mm rise | 2 | 4 | 2 | near-singular |
| Zero-length distance relation | 0 | 4 | 4 | singular |
| Duplicate horizontal equations on a non-degenerate line | 1 | 4 | 3 | redundant / not applicable |

Acceptance rules:
- Verify rank, equation count, redundant-equation count, DOF, and singularity independently.
- Near-singular cases must retain full expected rank while the normalized Jacobian condition ratio falls below the configured warning threshold.
- A zero/degenerate Jacobian row is reported as singular even if it also contributes to equation-count redundancy.
- Duplicate non-zero rows remain classified as redundant constraints, not as geometric singularities.
- Repeated evaluation must return identical diagnostics and must not mutate source Sketch geometry.

The nonlinear constraint Jacobian is still evaluated by central finite differences. Rank and conditioning now use a one-sided Jacobi SVD directly on the rectangular Jacobian (not on JᵀJ), while the damped least-squares step uses column-pivoted Householder QR on an augmented system. The solver reports these methods explicitly. The near-singular recovery fixture checks that a perturbed sketch converges without forming normal equations. These fixtures validate known configurations and threshold behavior; they are not a complete qualification corpus for every constraint family.

## OCCT chained Feature rebuild matrix

The browser integration suite now exercises real OCCT B-rep operations and composes operation history through:
- Loft → Fillet → Boolean fuse, starting from a circular-frustum Loft and a second overlapping solid.
- Fillet → Boolean fuse, starting from the reference box.
- Loft → Fillet, starting from the circular-frustum Loft.
- Parameter-edited box (width 10 → 12 mm) → Fillet.
- Parameter-edited Loft (radii 5/10 mm and height 10 mm → radii 6/11 mm and height 12 mm) → Fillet.
- Existing Boolean → Shell, Boolean, Fillet, Shell, and Loft baseline cases.

For every chain, acceptance requires a valid positive-volume B-rep, non-empty OCCT topology evolution, unique final face/edge/vertex names, and valid composed parent lineage. A TypeScript-level five-feature dependency-graph regression also verifies ordered replay, propagation of an upstream parameter edit through all downstream features, and whole-chain rollback when a downstream executor fails. The changed Loft also has an independent analytical frustum-volume expectation:
`V = πh(r₁² + r₁r₂ + r₂²)/3`.

Parameter rebuilds are fresh Feature executions with changed inputs. Their success proves that the current worker can regenerate geometry from the changed parameters and pass that output into a downstream Feature. It does not prove complete interactive dependency-graph recompute, stable face naming across arbitrary parameter changes, or topology equivalence for every degeneracy.

## Required evidence and limits

- Preserve the generated JSON report and BREP artifacts from the real-browser OCCT workflow.
- Report each failed operation with input parameters, expected result, actual result, and topology-history diagnostics.
- Do not infer unchanged identity where OCCT did not provide history. Unresolved lineage must remain visible.
- A passing run is evidence for these exact fixtures and tolerances only. It is not certification for lift design calculations, safety factors, code compliance, or parity with LiftDesigner.


## Manufacturer reference data — first validation anchors

The regression suite includes published, traceable dimensional data for two real components:

- Elevator guide rail **T70/A**: nominal section 70 × 65 × 9 mm; area 9.4 cm²; mass 7.379 kg/m; published second moments 40.950 and 18.860 cm⁴; section moduli 9.169 and 5.389 cm³. Source: https://www.celikray.com/en/elevator-guide-rails-series-productpage/
- Escalator step chain **C-13T-14.29**: pitch 68.4 mm; roller diameter 32 mm; pin diameter 14.29 mm; plate depth 38.5 mm; plate thickness 4.8 mm; step interval 410.4 mm; minimum tensile strength 127.4 kN; average tensile strength 140 kN. Source: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS:TP01005001002002&Product=50-21092015-088647

The new manufacturer-reference tests verify unit conversions, mass-per-length consistency, dimensional ratios and published values. They do **not** yet validate a vendor-native STEP solid, material certificate, rail buckling/deflection under a defined installation load, chain fatigue, safety factor, or regulatory compliance. The TraceParts listing advertises CAD formats, but the vendor-native model has not yet been downloaded and checked into the project. Geometry and drawings must not be labelled manufacturer-exact until that source model and its revision/tolerances are imported and compared.
