# MR/MRL Parametric Foundation — 2026-12-23

## Scope implemented
- Added optional MR/MRL arrangement and machine-room / traction-machine envelope parameters to the central `LiftDesignInput` schema. Legacy projects resolve to MRL without changing stored project data.
- The CAD generator now derives a separate machine-room envelope for MR and a traction-machine envelope for both MR and MRL from the central parameters.
- MR machine placement is derived from room dimensions unless explicit X/Y coordinates are supplied. MRL machine placement is derived from the shaft envelope and checked against the overhead.
- ShaftWizard exposes the arrangement selector and optional room/machine dimensions and plan coordinates.
- Validation rejects invalid dimensions and machine placements outside the selected MR/MRL envelope.
- The generated CAD parts and bounds feed the existing shared drawing / export derivation pipeline, so parameter changes rebuild the same derived model revision.

## Explicit limitations
- These are preliminary rectangular envelopes, not manufacturer geometry.
- No motor torque, sheave diameter, rope reeving, suspension ratio, braking, vibration, access route or structural support calculation is implied.
- MR room is currently represented as an above-shaft envelope; adjacent / side machine-room layouts are not yet modeled.
- Hydraulic jack, cylinder and power-unit arrangements are not part of this change.
- Do not use these envelopes as construction drawings or compliance evidence.

## Verification
- Calculation results now carry the resolved MR/MRL arrangement and the same machine/room envelope dimensions and plan coordinates used by CAD generation. Hydraulic projects explicitly report a hydraulic arrangement and no traction machine envelope.
- Added regression coverage for MR/MRL calculation metadata, generated geometry and placement validation.
- Latest verified implementation commit: `ab4077aa2be4cc774b32f9401b576c46c0fe2a83`.
- CI: 26/26 test files and 197/197 tests passed; TypeScript and production build passed.
- Project core quality: 13/13 test files and 64/64 tests passed; production and full dependency audits reported zero vulnerabilities.
- OCCT WebAssembly integration: 4/4 browser tests passed. Exact-contact smoke test: 2/2 browser tests passed.
- The calculation output records the preliminary drive envelope only; it does not calculate motor sizing, torque, suspension, rope reeving, braking or manufacturer-specific performance.


## Release note
The final calculation-metadata commit passed CI and browser checks. A production deployment for that final commit has not yet been confirmed; the preceding geometry commit had a successful production deployment. Keep the final calculation changes as verified source until deployment is explicitly run and checked.
