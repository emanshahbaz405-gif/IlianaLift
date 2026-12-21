# Design parameter propagation audit and implementation

## Scope

This increment connects the central elevator/escalator project parameters and named expressions to derived geometry, component envelopes, preliminary calculations, advanced analysis, and generated drawings. It preserves the legacy designer adapter, CAD constraints, Feature Tree, assembly solver, and OCCT executor.

## Source of truth and revision trace

- `EngineeringProjectModel.parameters` remains the base parameter record.
- `parametricDefinitions` are evaluated in dependency order and applied only when the expression resolves and its physical dimension matches the target parameter.
- `deriveEngineeringProject` resolves the same parameter set before building CAD parts, preliminary calculations, and drawing views.
- Derived results expose `sourceRevision` and `parameterIssues`; the workbench displays the source revision and surfaces unsupported targets, expression failures, and target-dimension mismatches.
- Advanced analysis now consumes the resolved parameter set, not the raw project parameter object, and reports the source project revision.
- Invalid expressions are not applied. The last base parameter value remains in use and the issue is visible; it is not silently treated as a successful update.

## Parameter targets

Elevator targets include travel, shaft width/depth, car width/depth/clear height, door width/height/thickness, guide-rail offset/width/depth, counterweight width/depth/height, buffer width/depth/height, pit, overhead, car mass, speed, floors, rated persons, balance factor, and efficiency. Escalator targets include rise, inclination, step width/pitch, speed, upper/lower horizontal steps, and pit depth.

Length values are stored in millimetres, mass in kilograms, speed in metres/second, angle in degrees, and count/ratio targets as dimensionless scalars. Expression quantities are converted to the model's target unit before application.

## Rated load rule

Rated elevator load is consistently calculated as:

`ratedPersons × 75 kg/person`

The rated passenger count must be a whole number. This is a project calculation basis, not a substitute for jurisdictional code, car-area limits, manufacturer ratings, or engineering approval.

## Geometry update

- Elevator car clear height is now an optional backwards-compatible input. Existing projects without it retain the established 2200 mm default.
- The elevator CAD car envelope uses the resolved clear height; the entrance door envelope uses resolved height/thickness and remains limited to the car clear height.
- Guide-rail envelope sections and offsets, counterweight envelope dimensions/placement, and buffer envelope dimensions/placement now use central parameters with backwards-compatible defaults.
- The Shaft Wizard exposes the cabin, door, and guide-rail dimensions; the named-expression panel exposes the additional counterweight and buffer targets.
- Shaft, car, door, and other currently supported dimensions continue to drive the shared CAD model and plan/elevation/isometric renderers.
- Escalator rise and step width continue to drive the truss, landings, step-path envelope, calculations, and drawing renderers from the same resolved parameter set.

## Regression coverage

`engineeringProjectParameterPropagation.test.ts` covers:
- Elevator expression updates to shaft geometry, car height, door height/thickness, guide-rail section, counterweight and buffer envelopes.
- The 75 kg/person rated load in both preliminary and advanced calculations.
- Drawing regeneration from changed project parameters.
- Escalator rise/width propagation to calculation, geometry, and drawings.
- Visible dimension mismatch reporting and preservation of the base parameter when an invalid expression is not applied.
- Rejection of fractional passenger counts so rated load remains an integer passenger count multiplied by 75 kg.

The existing legacy/CAD integration, lift CAD regression, lift design regression, escalator wizard, Feature Tree, assembly, and OCCT tests remain in place.

## Remaining engineering limitations

- Current geometry for several elevator/escalator components is still an explicitly conceptual envelope, not manufacturer-certified solid geometry.
- The advanced mechanical/drive analysis retains its documented assumptions and user-entered evidence inputs; it is not a certified structural, rope, brake, traction, hydraulic, or safety calculation.
- Some component dimensions (including rail profiles, bracket spacing, buffer selection, door operator, suspension arrangement, and manufacturer-specific clearances) still require documented project or manufacturer inputs before they can be considered resolved.
- Parameter propagation is now traced by source revision; the next increments must extend the same provenance contract to BOM rows, detailed drawing dimensions, and imported manufacturer components.

## APK policy

Android APK workflow is manual-only. No APK is built on ordinary commits while the design work is in progress. A single release build and device validation are deferred until the design workstream is complete.
