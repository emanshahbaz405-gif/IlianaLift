# Engineering calculations audit and implementation

Date: 2026-12-21
Repository: `emanshahbaz405-gif/IlianaLift`
Scope: rated load, traction, hydraulic drive, escalator drive, preliminary structural screening, source traceability and safety evidence.

## Source of truth and rated load

- Person-rated passenger, home and panoramic systems calculate rated load as `ratedPersons × 75 kg/person`.
- Freight, hospital, vehicle and industrial systems retain an explicit `ratedLoadKg`; the value is not rounded to a multiple of 75 kg.
- Legacy passenger/home profiles are normalized so the visible `loadKg` field matches persons × 75 kg.
- Older freight projects recover explicit kg capacity from their legacy design profile when the central field is absent.
- Parametric `ratedLoadKg` is accepted for explicit-capacity systems and rejected for person-rated systems; person-rated capacity is controlled by `ratedPersons`.
- The legacy component selector uses the same rated-load basis.

## Traction elevator calculations

- The preliminary power estimate uses the greater of full-car and empty-car imbalance:
  `max(ratedLoad × (1 − balanceFactor), ratedLoad × balanceFactor)`.
- Rope mass includes the entered suspension ratio.
- The MBL-to-design-tension screening ratio uses entered rope count, manufacturer MBL per rope, suspension ratio, dynamic factor and rope-termination efficiency.
- No generic 55 kN rope or automatic suggested rope count is generated.
- The simplified capstan traction reserve remains a screening relation only; it is not a traction compliance result.
- The MBL ratio is not compared with a universal pass/fail threshold. The applicable standard edition, suspension layout, rope construction, sheave groove, bending fatigue and termination design must be verified separately.

## Hydraulic elevator calculations

A separate hydraulic branch now reports preliminary:

- Rated load and total moving mass.
- Force per cylinder, based on cylinder count and 1:1 or 2:1 reeving.
- Theoretical piston area, operating pressure and pressure margin against the entered component limit.
- Required pump flow, hydraulic power, motor torque, theoretical pump displacement and cylinder stroke.
- Stopping-distance estimate from the entered deceleration.

For 2:1 indirect reeving, the model halves cylinder force and doubles piston speed and stroke relative to car travel. This preserves ideal mechanical power before losses.

A separate ideal Euler-column screening check can be run for a solid circular piston rod when rod diameter, unsupported length, end-condition factor, elastic modulus and yield strength are supplied. It is not a cylinder-barrel, pressure-vessel or certified rod-buckling calculation.

Traction rope, sheave and counterweight metrics are not shown for hydraulic drive.

## Escalator calculations

The existing preliminary model continues to estimate incline geometry, step count, theoretical/practical throughput, gravity-only drive power, motor torque, handrail speed difference and stopping distance. The truss beam screening check is available when source-backed span, equivalent point load, section modulus, second moment, material modulus/yield strength and project deflection limit are entered.

## Preliminary structural screening

### Elevator guide rail and escalator truss

A documented-input beam screen uses a simply supported span with a central point load:

- (M_{max}=P L/4)
- (sigma=M/Z)
- (delta=P L^3/(48 E I))

The report includes bending stress, deflection, stress/yield utilization and deflection/allowable utilization. Guide-rail lateral load must be supplied from a separate design calculation or applicable verified source; it is not inferred from car mass alone.

This approximation does not model actual rail brackets, guide-shoe load distribution, eccentricity, safety-gear impact, torsion, multiple spans, local buckling, fatigue or shaft anchorage. The escalator truss screen is not a 3D frame or finite-element analysis.

## Input evidence and revision traceability

Each advanced analysis input and each central model input can be associated with:

- HTTP(S) source URL, document title, revision and document date.
- Reviewer name and review timestamp.
- The exact numeric value that was reviewed.

A source is counted as verified only when the evidence record is complete and its `verifiedValue` still equals the current value. Changing a numeric input makes the previous evidence stale. Invalid/out-of-range inputs are not counted as verified even if a record exists for the raw value.

The manufacturer evidence validator now checks a real ISO date pattern and rejects impossible calendar dates.

## Safety evidence checklist

The analysis panel includes equipment-specific evidence lists.

Elevator items include governor, safety gear, machine brake, buffers, door interlocks, final limits, emergency rescue, load test and either traction or hydraulic-specific checks. Escalator items include emergency stops, brake, handrail synchronization, comb, skirt, step chain and access protection.

These entries track source documents and review status only. Completing the list is not automated proof of compliance or safety certification.

## Automated regression coverage

- 75 kg/person passenger and home capacity.
- Exact explicit kg capacity for freight/hospital/vehicle/industrial systems.
- Worst full-load/empty-car traction imbalance.
- Hydraulic pressure, cylinder force, flow, power, 1:1/2:1 reeving and rod Euler screening.
- Traction MBL ratio only when rope count and manufacturer MBL are supplied.
- Guide rail and escalator truss beam screening formulas.
- Evidence completeness, stale values, invalid input handling and safety checklist applicability.
- Legacy designer and CAD parameter synchronization.

## Remaining engineering work

- Code-edition-specific acceptance criteria and jurisdictional standards mapping.
- Full guide-rail calculations using actual safety-gear loads, bracket geometry, support conditions, eccentricity, torsion and material tolerances.
- Full escalator truss/frame, step-chain, sprocket, handrail-drive and brake calculations.
- Hydraulic cylinder shell/pressure design, hollow piston-rod buckling, side-load, fatigue, anchorage, pipe-burst/rupture valve and oil/thermal duty calculations.
- Traction rope bending fatigue, groove geometry, termination efficiency source verification, compensation ropes, rotating inertia, gearbox and motor thermal duty.
- Machine brake holding torque and emergency stopping verification using actual brake/drive data.
- Safety device test records and local authority acceptance; the current checklist is evidence tracking only.
- Full tolerance-stack analysis and finite-element validation where required.

No output in this module is a certified engineering design or a substitute for review by a qualified elevator/escalator engineer against the applicable standard edition and project jurisdiction.

## APK policy

Android APK remains manual-only. No APK is built during this design workstream. One signed release APK and physical-device validation are deferred until the design, calculations, safety evidence, drawings, BOM and manufacturer traceability stages are complete.
