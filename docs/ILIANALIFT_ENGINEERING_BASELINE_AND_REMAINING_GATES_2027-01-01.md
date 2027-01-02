# IlianaLift engineering baseline and remaining gates — 2027-01-01

## Baseline

- Repository: `emanshahbaz405-gif/IlianaLift`
- Working branch: `main` only.
- Latest traction-model code verified by CI: `153cedbee5cb1050a3512a64c76195504ce38de4`.
- Current change set adds explicit evidence tracking for traction-rope diameter and sheave groove count, plus regression assertions.
- No APK build, release, or Production deployment is part of this phase.

## Verified implementation already present

1. **Parametric feature reconstruction:** `cadFeatureGraph.ts` builds and topologically recomputes feature dependencies, rejects invalid/cyclic/missing dependencies and stale outputs, and includes Sketch/Loft/Sweep dependency coverage. Do not reopen this as an unimplemented item.
2. **OCCT WebAssembly:** the preceding successful artifact on `b3ee547...` reported 51 cases, zero failures, including geometry and topology fixtures. The exact-contact smoke test on that same commit also completed successfully (run 53026964131).
3. **MR/MRL and access envelopes:** central parameters, ShaftWizard inputs, machine/room envelopes, and maintenance/access/extraction audit structures exist. They remain preliminary where manufacturer/architectural dimensions or regulatory clearances are not documented.
4. **Hydraulic routes:** central `hydraulicPipeRoutes` and `hydraulicPortReferences`, persistence/revision invalidation, pressure/flow/source validation, route collision checks, and hose outer-envelope sweep features exist. This is not a missing-schema task.
5. **Source register:** project-held Hydronic, KLEEMANN, GMV, Gates/Parker, chain and JB/T/Otis references are indexed in the engineering source documents. Do not request those same files again.

## Defect corrected in this phase

The advanced engineering evidence summary omitted two central traction parameters even though the ShaftWizard and CAD model expose and consume them:
- `tractionRopeDiameterMm`
- `tractionSheaveGrooveCount`

They are now included in the central evidence-value set, and the 2:1 traction regression test asserts that both appear as unverified when no accepted evidence is attached. This prevents the evidence report from silently omitting these geometry-critical inputs.

## Remaining engineering gates — ordered

### Gate 1 — Traction calculation model validation (open; highest priority)
The current analysis calculates approximate rope mass/load, a simplified capstan traction ratio, estimated sheave torque, and steady-state motor power. Its own assumptions explicitly exclude or simplify:
- full reeving and actual rope segment lengths, compensation ropes, terminations and unequal rope load sharing;
- acceleration/deceleration inertia, friction, gearbox and bearing losses, duty/service factors and thermal limits;
- groove profile/angle, rope bending, contact pressure, wrap geometry and applicable traction acceptance criteria;
- certified rope construction, minimum breaking force, sheave diameter/groove compatibility, machine rating and brake performance.

The 1:1 and 2:1 inputs and CAD paths exist, but this does not establish a standards-compliant traction design. Replace the preliminary calculations only after the actual rope path, machine, sheave, rope and standard inputs are tied to cited manufacturer documents. Add independent numerical reference cases and invalid/stale evidence tests before changing formula behavior.

### Gate 2 — MR/MRL physical layout and maintenance/extraction proof (open)
The wizard and CAD model provide machine-room/MRL envelopes and access/service/extraction envelopes. The current dimensions can be user-entered or conceptual. Still required:
- exact selected machine model, mass, envelope, mounting/anchor locations, sheave axis and service-side drawing;
- verified access door clear opening and swing, horizontal/vertical access path, lifting/hoist capacity and extraction route;
- clearances and working spaces checked against the selected applicable standard and project architecture;
- regression fixtures for actual MR and MRL arrangements, not only envelope placeholders.

### Gate 3 — Hydraulic jack port and hose assembly (open)
Route infrastructure and hose sweep geometry exist. A production-ready assembly remains blocked by the unresolved MINI 80×5 lower-port interface (thread/seal/bore/center/orientation) and by the absence of an approved hose/fitting combination for the actual MHY4 flow/pressure envelope. Do not repurpose the M30 upper ram detail or substitute KLEEMANN/GMV dimensions for Hydronic. Continue only with an exact manufacturer interface drawing or written confirmation. Keep route geometry explicitly unapproved until then.

### Gate 4 — Escalator C-13T mating sprocket and chain identity (open)
The chain references establish useful dimensions, but the exact chain application/identity and matching sprocket tooth count, tooth form, width, hub, bore, keyway and material/heat-treatment are not proven. The user's 19-link observation is retained as a separate reference and must not be converted into a sprocket tooth count. Obtain an exact matched supplier/OEM drawing before production CAD.

### Gate 5 — Manufacturing documentation and release validation (open)
Complete and test:
- dimensioned shaft, cabin, door, rail and equipment layout drawings with revision/title block/scale/dimension chains;
- assembly/motion/collision cases for full elevator travel and escalator chain loop, including intentional rope/sheave contact separated from unintended collisions;
- BOM traceability (quantity, unit, manufacturer, part/model, source, revision, approval state, mass and price provenance);
- export/import validation for STEP/BREP/DXF/PDF and BIM exchange where supported;
- end-to-end regression from central parameter change through recompute, 3D geometry, calculation, drawing and BOM.

## Verification status for this change

GitHub Actions were triggered for the new commit. The following run IDs were observed while still executing; their final outcomes must be read from Actions before this change is called green:
- Project Core Quality: 53100457096
- IlianaLift CI: 53100457088
- OCCT WebAssembly integration: 53100457015
- OCCT exact-contact smoke test: 53100457177

A passing CI run verifies code quality and the automated fixtures; it does not certify lift safety or replace manufacturer approval. No APK or Production deployment is authorized by this audit.


## Traction-model implementation update — 2027-01-01

This section supersedes the earlier Gate 1 description above. The preliminary duplicate calculations have now been consolidated into one shared source:

- Module: `engineering-app/src/engineering/tractionDriveCalculation.ts`
- Consumers: `liftDesignEngine.tsx`, advanced engineering report, and `deriveEngineeringProject`.
- Shared acceleration default: `DEFAULT_TRACTION_ACCELERATION_MS2 = 0.8`; the project analysis input overrides it and the same value is passed to the CAD-derived model and report.
- The model separately reports static side tensions, acceleration increment, acceleration-adjusted tension, and the additional residual/service dynamic factor. The dynamic factor is applied after explicit acceleration and must be specified so acceleration is not counted twice.
- Outputs include estimated rope mass/length, D/d, effective MBL screening ratio, static and peak sheave torque, sheave RPM, steady and peak mechanical power, and steady and peak drive input power.
- Rope length is still an envelope estimate based on travel and reeving ratio. It is not a substitute for the real rope-path drawing or exact suspended segment lengths.
- Capstan remains screening-only. The model explicitly states that it does not represent actual groove profile, groove angle, contact pressure, rope construction, wear, transient slip or manufacturer traction tables.

### Manufacturer-specific check added

For the catalogued Montanari MGV25M record, the implementation now checks the published Rev.11 Table 14 combinations for sheave diameter, rope diameter, rope count, center pitch and face-width variant. The covered sheave variants are 210, 240 and 320 mm. Incompatible combinations are rejected; incomplete variants are flagged.

The MGV25M table does not supply the complete groove cross-section needed to validate actual rope contact. Therefore this check validates the published combination table only; it does not certify traction or permit final machine/rope selection. The manufacturer-specific static directional load limits also remain subject to actual installation orientation and nameplate confirmation.

### CAD, report, BOM and stale-result handling

- The calculation report and derived CAD project now consume the same traction calculation result and acceleration input.
- The BOM export includes calculation source revision, status, suspension ratio, design rope tension, peak sheave torque/speed and peak drive input power.
- BOM calculation values are emitted only when the calculation source revision matches the project revision. A stale revision is marked `stale` and the derived numeric fields are withheld.
- A regression test compares the report and derived CAD traction values at the same project revision; another verifies that stale BOM calculation values are blocked.

### Regression coverage and verified automation

The test matrix independently exercises 1:1 and 2:1 reeving, load changes, rope-count changes, sheave-diameter changes, acceleration and residual dynamic-factor separation, invalid groove counts, MGV25M catalog combinations, report/CAD parity and BOM revision gating.

On code commit `153cedbee5cb1050a3512a64c76195504ce38de4`, GitHub Actions completed successfully:
- IlianaLift CI: 351 tests passed across 34 test files — run [53103645955](https://github.com/emanshahbaz405-gif/IlianaLift/actions/runs/53103645955).
- Project Core Quality: success — run [53103645994](https://github.com/emanshahbaz405-gif/IlianaLift/actions/runs/53103645994).
- OCCT WebAssembly integration and artifact upload: success — run [53103645917](https://github.com/emanshahbaz405-gif/IlianaLift/actions/runs/53103645917).
- OCCT exact-contact smoke test and contact-report upload: success — run [53103645968](https://github.com/emanshahbaz405-gif/IlianaLift/actions/runs/53103645968).

Artifacts:
- OCCT BREP fixtures and geometry report: artifact `18387527009`.
- Exact-contact measurements: artifact `18387451496`.

### Remaining gates after this implementation

1. Obtain the actual selected machine/rope/sheave reeving drawing, including exact rope segment lengths, terminations, compensation ropes and equalization method.
2. Obtain the exact groove cross-section and manufacturer traction/contact-pressure data, including applicable rope construction, groove angle, wrap and surface condition.
3. Confirm motor/gearbox ratio, motor-to-sheave speed mapping, drivetrain efficiency, rotating inertia, friction, thermal duty, brake limits and transient/emergency load cases.
4. Validate D/d, bending fatigue, rope safety factors, load sharing, traction reserve and all full/empty, acceleration/deceleration and stopping cases against the selected applicable standard and manufacturer documentation.
5. Keep all current outputs preliminary until those source and standards gates are closed by engineering review.

The central calculation, report/CAD parity, revision-gated BOM and automated 1:1/2:1 regression work are implemented and green. Manufacturer groove-contact validation and final safety/design approval are not complete. No APK or Production deployment was performed.


## Controlled engineering sign-off traceability matrix — 2027-01-01

The four remaining traction-drive engineering sign-off gates are now mapped to actual calculation inputs, downstream report/CAD/BOM outputs, required manufacturer/standard evidence, acceptance criteria and an evidence-register template. See [TRACTION_ENGINEERING_SIGNOFF_TRACEABILITY_MATRIX_2027-01-01.md](TRACTION_ENGINEERING_SIGNOFF_TRACEABILITY_MATRIX_2027-01-01.md).

This is a documentation-only traceability change. It does not modify calculation formulas, default values or code. G1–G4 remain OPEN until project-specific source documents are verified and engineering review is recorded. No APK or Production deployment was performed.


## G3 manufacturer evidence update — MGV25M Rev11

The current official Montanari MGV25 manual (REV11_04_2026) has been checked and the reference catalog now records the published machine inertia (0.2 kg·m²), duty rating (240 starts/hour at 40% ED, S5), RTW350 brake data (2 × 410 N·m, 2 × 82 W, 207 VDC, 2 × 0.4 A), and PTC/fan thermal protection (winding temperature up to 130 °C). This supersedes any older 180 starts/hour transcription. The machine code is repeated across multiple electrical/speed rows, so the exact nameplate/order variant remains unconfirmed. These values are evidence records only; no calculation formula or default was changed and no brake/stopping approval is implied. See the updated manufacturer source validation and traceability matrix.


## Escalator chain update — 2027-01-02

OCCT WebAssembly, exact-contact smoke, main IlianaLift CI and project-core quality all completed successfully on commit `a46504ef428deb2793ab56f55f8f36e45c56e070` before the current C-13T component update. The new C-13T pin-envelope code and its OCCT primitive test are now in a newer CI run; do not treat them as accepted until those latest runs finish.

Donghua's C-13T source now provides pin maximum diameter/length and the table labels for both bush diameters and bush length. The central mechanism adds pin maximum-dimension parametric envelopes only. The official general chain-sprocket catalogue page does not provide a matching C-13T escalator sprocket drawing. Plate outline, bush/roller fits, roller axial width, step attachments, tooth profile and exact shaft/bearing data remain open. No manufacturing drawings or production release are authorized by this partial geometry.


## Chain-loop view and central model test coverage — 2027-01-02

The escalator derived model now exports both the expanded C-13T dimensional reference and a separate kinematic chain-loop/return-path SVG. The latter is included in the CAD drawing sheet and has tests for its return-path labeling and explicit no-tooth-profile boundary. The central project propagation test now checks that selecting C-13T creates the expected per-pitch pin maximum envelopes in both rows and exposes both drawings. This is parametric envelope/reference geometry only; no full plate/bush/roller assembly, step attachment, shaft/bearing or truss-member drawing has been accepted yet.


The BOM CSV now records geometry status, geometry definition basis and part description. The C-13T pin rows are explicitly parametric maximum envelopes with bounding-box volume estimates, not committed B-reps; mass remains blank without an approved material density. This improves traceability but does not close the manufacturing BOM gate.
