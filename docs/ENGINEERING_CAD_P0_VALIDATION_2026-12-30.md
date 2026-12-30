# CAD P0 validation report — 2026-12-30

## Scope and acceptance boundary

This report records the verified P0 CAD/OCCT baseline on `main`. It distinguishes real browser/OCCT test evidence from construction approval. Passing CI proves the tested software paths in the CI environment; it does not certify supplier-specific geometry, installation compliance, or a finished elevator/escalator design.

## Verified source revision

- Commit: `a70285e8e576238fc66b7ccb6eac5280e7ee18ff`
- Branch: `main`
- No side branch was created.
- No production Worker, production D1 database, DNS, APK, or signing configuration was changed.

## CI evidence

All four required workflows completed successfully on the same commit:

| Workflow | Run | Result |
|---|---:|---|
| IlianaLift CI | 52700759430 | success |
| Project Core Quality | 52700759441 | success |
| OCCT Exact Contact | 52700759538 | success |
| OCCT WebAssembly Integration | 52700760035 | success |

The real-browser OCCT suite completed **8/8 tests** in Chromium and uploaded its B-Rep reference fixture artifact.

## P0 coverage verified

### Sketch-driven rebuild

Real OCCT Worker/Feature Graph replay now checks source edits and measured output volume for:

- Extrude: 10×10×10 mm profile-volume fixture, then source Sketch width edit and rebuild.
- Revolve: source profile edit and rebuilt revolved volume.
- Loft: source section edit and rebuilt loft volume.
- Sweep: independent path Sketch edit and rebuilt swept volume.

Each case checks that the source edit invalidates the dependent feature, that the feature is rebuilt through the real OCCT Worker, that the resulting volume matches the expected geometry, and that stale Sketch references are cleared after commit.

### Multi-operation Feature Graph

A real B-Rep chain executes:

`Boolean → Fillet → Shell → Linear Pattern`

The test checks graph preflight, successful completion of each operation, valid output B-Rep, positive shell volume, and the expected two-instance pattern volume.

The Shell result also checks:
- OCCT topology evolution is present.
- Persistent face names are present and unique.
- Topology lineage is retained with an `occt-history` mapping.

### Rollback

A deliberate invalid edge selection is introduced after a valid Transform feature. The test verifies that:
- The invalid Feature is reported as failed.
- The graph reports rollback.
- The completed list is cleared.
- Neither transient output is committed to the returned project parts.

### Existing dependency/version safety

The existing unit suites also verify:
- Async replay results are discarded if the project revision changes during execution.
- A rebuilt result that is still marked stale is rejected.
- Downstream replay is blocked when a preserved snapshot is stale.
- Sketch revision changes invalidate dependent output geometry and snapshots.
- Loft section Sketches and independent Sweep path Sketches are tracked.
- Missing source Sketches block Feature Graph preflight.
- Rebuild provenance records the source project revision and current Sketch revisions.

### Dependency audit

The full and production dependency audit failures for `minimatch` and `tar` were corrected through compatible npm overrides. The Project Core Quality workflow and full CI passed after the correction; no production dependency downgrade was introduced.

## Engineering limitations that remain

This P0 result does **not** mean the CAD platform is construction-ready. The following supplier-specific and mechanical work remains open:

1. Traction elevator: the drive/sheave/rope assembly still has centerline-only evidence. Groove profile, rope specification, terminations, brake, motor/shaft/bearing integration, and exact B-Rep contact through full travel need source-backed validation.
2. Hydraulic elevator: Hydronic MINI 80x5 is a drawing-reconstructed partial geometry. Its pressure-port coordinates and connector remain unresolved. Blain PU60 dimensional references conflict between official revisions and are not accepted as a confirmed part. No hydraulic route may be treated as valid until both endpoint ports and hose specifications are verified.
3. Escalator: the chain links remain centerline references; pin/bush/roller solids, manufacturer sprocket tooth profile, and exact roller-tooth B-Rep contact remain blocked.
4. Engineering outputs: manufacturing drawings, verified dimensions/tolerances, source-backed BOM, and final calculation reports still require completion and validation.

## Next agreed work sequence

1. Continue the elevator mechanism branch, starting with the unfinished source-backed hydraulic route/port integration and then the traction drive and reeving mechanism.
2. Complete the escalator chain, step, sprocket and return-path mechanism with manufacturer-backed parts.
3. Complete and validate engineering drawings, calculations, collision reports and BOM.
4. Only after those acceptance gates pass, consider final APK and release/deployment work.

No supplier dimension, port thread, hose bend radius, sprocket tooth profile, or rope groove geometry may be inferred or invented. Unverified geometry must remain explicitly marked as preliminary, reference-only, centerline-only, or drawing-reconstructed partial.
