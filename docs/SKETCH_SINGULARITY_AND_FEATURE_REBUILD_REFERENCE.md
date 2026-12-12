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

The current rank calculation is numerical and finite-difference based. These fixtures validate known configurations and threshold behavior; they do not replace a scale-aware SVD/QR solver or a broad reference corpus for all constraint families.

## OCCT chained Feature rebuild matrix

The browser integration suite now exercises real OCCT B-rep operations and composes operation history through:
- Fillet → Fillet on a second edge, starting from the reference box.
- Loft → Fillet, starting from the circular-frustum Loft.
- Parameter-edited box (width 10 → 12 mm) → Fillet.
- Parameter-edited Loft (radii 5/10 mm and height 10 mm → radii 6/11 mm and height 12 mm) → Fillet.
- Existing Boolean → Shell, Boolean, Fillet, Shell, and Loft baseline cases.

For every chain, acceptance requires a valid positive-volume B-rep, non-empty OCCT topology evolution, unique final face/edge/vertex names, and valid composed parent lineage. The changed Loft also has an independent analytical frustum-volume expectation:
`V = πh(r₁² + r₁r₂ + r₂²)/3`.

Parameter rebuilds are fresh Feature executions with changed inputs. Their success proves that the current worker can regenerate geometry from the changed parameters and pass that output into a downstream Feature. It does not prove complete interactive dependency-graph recompute, stable face naming across arbitrary parameter changes, or topology equivalence for every degeneracy.

## Required evidence and limits

- Preserve the generated JSON report and BREP artifacts from the real-browser OCCT workflow.
- Report each failed operation with input parameters, expected result, actual result, and topology-history diagnostics.
- Do not infer unchanged identity where OCCT did not provide history. Unresolved lineage must remain visible.
- A passing run is evidence for these exact fixtures and tolerances only. It is not certification for lift design calculations, safety factors, code compliance, or parity with LiftDesigner.
