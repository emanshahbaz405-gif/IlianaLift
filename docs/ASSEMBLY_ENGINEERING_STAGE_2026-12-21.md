# Assembly engineering — audit and implementation

Date: 2026-12-21
Repository: `emanshahbaz405-gif/IlianaLift`
Scope: nested assembly structure, joint relationships, motion preview, collision checks, tolerances, and project persistence.

## Existing capabilities retained

- Joint validation and reference mobility tests for fixed, revolute, slider, distance, cylindrical, screw, planar, ball, gear and belt relations.
- Existing kinematic equations and solver, including rank/DOF, redundancy, singularity, loop and residual diagnostics.
- Motion preview with failed-frame preservation, blocked downstream frames, continuity metrics, and sampled swept Mesh/BVH collision.
- Static exact OCCT B-rep interference using Boolean Common, minimum distance, volume and contact-dimension diagnostics.
- Nested assembly validation for invalid/duplicate IDs, missing parents, self-parenting, cycles, missing parts and duplicate membership.
- Cloud project snapshots and versioned save/load through the existing model serializer.

No kinematic solver rewrite was performed.

## Gaps found in the workbench

1. The assembly panel could create parent/child assemblies but displayed only a flat list, not the actual nested tree or part membership.
2. Joint records were persisted, but the panel did not show a readable parent/child endpoint status list.
3. Motion driver values were passed directly to the solver. Revolute and screw solvers use radians, while the UI displayed generic values; the default range of 0–90 could therefore be interpreted as radians rather than degrees.
4. Motion driver configuration and collision tolerances were component-local state, not project data; they were lost when reloading or switching projects.
5. Exact B-rep interference was available for a static pose, while the motion path used sampled Mesh/BVH checks only.
6. Assembly, joint, driver and tolerance persistence had no focused model-serializer round-trip regression suite.

## Implemented

- Added a deterministic nested assembly tree view, direct part membership, unassigned part listing, and readable joint endpoint/status diagnostics.
- Persisted `assemblyMotionSettings` and `assemblyToleranceSettings` in the central project model, with validated update functions and backwards-compatible defaults.
- Motion settings store rotational limits in degrees for revolute/screw drivers and linear limits in millimetres for slider drivers. UI values are converted to/from solver radians where required. The underlying kinematic equations are unchanged.
- Added play/pause, previous/next frame, safe apply, and preview restore controls. Playback stops at failed/blocked frames.
- Added user-configurable Mesh broadphase expansion, OCCT distance tolerance, OCCT overlap-volume tolerance, and a bounded exact-motion sample count.
- Added per-joint linear (mm) and angular (degrees) interface tolerances with validation and post-solve residual diagnostics. The tolerance evaluator respects each joint’s allowed degrees of freedom (e.g. axial slider travel, planar motion, and screw pitch) and does not alter the kinematic equations.
- Added exact OCCT B-rep interference checks at evenly spaced, successfully solved motion frames. Frames without at least two B-rep parts are reported as unverified. The result is explicitly a bounded sample, not a continuous swept-B-rep proof.
- Project revision guards discard stale exact-motion results.
- Added a lifecycle regression suite for nested elevator assembly structure, joints, driver settings, collision tolerances, and serialize/deserialize round-trip. Reference structures are built from actual generated elevator/escalator component IDs and validated for missing references.
- Added tests for rotational unit conversion and bounded exact-motion frame selection. The joint and motion suites are now included in the main `npm test` command.

## Tolerance semantics

- `meshBroadphaseMm` expands the Mesh/BVH broadphase candidate bounds. It is not a guaranteed minimum-clearance detector.
- `occtDistanceMm` is the exact B-rep proximity/contact tolerance passed to OCCT.
- `occtVolumeMm3` is the minimum overlap-volume tolerance for classifying volumetric interference.
- Per-joint `linearToleranceMm` and `angularToleranceDeg` are checked against post-solve interface residuals; slider/cylindrical/screw/planar allowed motion is accounted for.
- The existing kinematic solver still uses its established global convergence residual. Per-joint tolerances are a separate verification layer and do not change solver convergence.

## Regression fixture limitations

The elevator and escalator reference assembly tests verify that real generated component IDs, assembly nesting, and joint references are valid. They are structural/reference fixtures, not manufacturer-specific mechanical assemblies and not proof of elevator/escalator certification. The current escalator step path and several elevator elements remain conceptual envelopes.

## Additional tolerance-stack calculation core

- Added `engineering-app/src/engineering/toleranceStack.ts` for signed dimensional chains.
- The calculation reports nominal size, worst-case minimum/maximum and separate RSS lower/upper limits.
- It flags dimensions as unverified unless a reviewer has marked them verified and a source document plus source revision are present.
- Added hole/shaft fit classification for clearance, transition and interference fits from limit dimensions.
- Added regression coverage for signed chains, RSS bounds, missing evidence, invalid tolerances and fit classes.
- Added a project-persisted tolerance-stack editor to the CAD workbench. Users can define multiple signed dimension chains, nominal dimensions, lower/upper deviations, source document/revision and review status; project serialization preserves these records.
- The editor reports nominal size, worst-case limits and RSS bounds. Missing or unreviewed source evidence is visibly marked unverified; the calculator does not invent manufacturer tolerances.
- Hole/shaft fit calculation classifies clearance, transition and interference fits from entered limit dimensions.
- Manufacturer-specific tolerance stacks still require verified component drawings/datasheets and fit standards. The generic editor does not infer a fit class from nominal size alone.

## Remaining engineering work

- Add a tolerance-stack report based on actual interface geometry, source dimensions, manufacturing tolerances, and fit classes. The current per-joint check evaluates assembly residuals against user-set limits but is not a full tolerance-stack analysis.
- Replace conceptual elevator/escalator envelopes with source-backed component geometry as manufacturer documents become available.
- Add a continuous or adaptively bounded swept B-rep method for critical motion paths; current exact path analysis checks selected solved poses only.
- Expand reference mechanisms using verified manufacturer geometry for traction suspension, sheaves, brake, counterweight guide interfaces, escalator step chain, sprockets, tracks and handrail drive.
- Add persistent assembly-level interference results and issue lifecycle (acknowledged/resolved/reopened) with source revision trace.
- Validate the full save/load lifecycle against a real authenticated Cloudflare D1 session on the final device pass; current automated coverage tests the exact serializer/deserializer used by cloud persistence.

## APK policy

The APK workflow remains manual-only. No APK is built for ordinary design commits. One signed release APK and physical-device validation are deferred until the design workflow, calculations, drawings, BOM, and manufacturer traceability stages are complete.
