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
- Added regression coverage for MR/MRL geometry and placement validation. CI must pass before this foundation is considered stabilized.
