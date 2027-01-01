# IlianaLift engineering baseline and remaining gates — 2027-01-01

## Baseline

- Repository: `emanshahbaz405-gif/IlianaLift`
- Working branch: `main` only.
- Audited baseline before this change: `b3ee547123dd7042765add503c78cce2befd4845`.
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
