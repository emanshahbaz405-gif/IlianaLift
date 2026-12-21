# Status update — 2026-12-21

The initial findings in this audit have been partly addressed by subsequent commits. See the current implementation and remaining gaps in [ASSEMBLY_ENGINEERING_STAGE_2026-12-21.md](./ASSEMBLY_ENGINEERING_STAGE_2026-12-21.md). The original observations below are retained as historical audit context and must not be read as the current implementation status.

# Assembly, Kinematics, Motion and Collision Audit — 2026-12-21

## Scope and preservation rule

This audit covers the current Assembly model, mechanical joints, kinematic solving, motion simulation, collision detection, OCCT B-rep interference, viewport integration, persistence and regression coverage.

**No solver rewrite is proposed.** The current numerical solver, Sketch solver, Three.js viewport, OCCT worker, and existing project schema are retained. Follow-up work should add validation, diagnostics, adapters, and narrowly scoped behavior around these systems.

## Existing implementation confirmed on `main`

### Assembly structure and transforms

- `EngineeringProjectModel` persists `assemblies` and `joints`.
- `CadAssembly` supports named assemblies, part membership and a parent assembly ID.
- Nested assembly traversal and rigid-group membership are implemented in `cadAdvanced.tsx`.
- Fixed joints are treated as rigid subassembly boundaries during group selection; movable joints are intended to remain kinematic boundaries.
- Group transforms preserve part centers, orientation and uniform scale, and the workbench validates/solves joints before committing a group transform.
- The viewport already supports multi-selection and transform gizmos.

### Mechanical joints and kinematics

- `CadJoint` currently declares fixed, revolute, slider, distance, cylindrical, screw, gear, belt, planar and ball joint kinds.
- `validateCadJoints` checks missing part references, self-links, duplicate IDs and some finite offsets/values.
- `solveAssemblyKinematics` supports spatial and planar modes, uses a numerical Jacobian/iterative solve, reports residuals, degrees of freedom, redundant equations, joint diagnostics, loop diagnostics and singularity indicators.
- Regression coverage includes driven four-bar mechanisms, branch preservation, dead-center behavior, contradictory loops, coupled Watt-style linkages, and multi-loop assemblies.
- The existing solver is a valuable asset and must not be replaced as part of this phase.

### Motion simulation

- `simulateAssemblyMotion` supports revolute, slider and screw drivers and generates up to 180 frames.
- Each frame is solved using the prior successful frame as the next seed, helping preserve branch continuity.
- Per-frame mesh collision and between-frame swept mesh sampling are already performed.
- The UI exposes driver range, frame count, a frame slider and basic residual/collision diagnostics.

### Collision and OCCT

- `detectMeshInterferences` uses world-space bounds as broadphase and `three-mesh-bvh` for triangle intersection, plus a containment check.
- `detectSweptMeshInterferences` interpolates translation, orientation and dimensions, with adaptive requested step count and a hard sample cap.
- `inspectOcctAssemblyInterferences` checks persisted B-rep parts using OCCT Common volume, minimum distance, and face/edge/vertex contact classification.
- The OCCT exact check applies part scale, rotation and translation, reports per-pair calculation errors distinctly, and is capped at 3,000 pairs.
- Browser smoke coverage checks overlap, separation, face/edge/vertex contact, sub-volume-tolerance overlap, and transformed/scaled/rotated placements.
- The exact OCCT pass is static-pose only; it is not yet a continuous B-rep collision test along the motion path.

### Interchange and persistence

- STEP/XCAF import preserves assembly paths and component placements in imported geometry.
- STEP AP242 and GLB assembly export are available for B-rep-backed parts.
- Project-level assemblies and joints are persisted with the engineering project model.

## Gaps and risks to address

### A. Joint input validation and diagnostics

1. Validate every numeric field before solving: primary/secondary/tertiary values, ratio, pitch, offsets, child offsets, rotation offsets and axis.
2. Reject unsupported/non-finite values with specific issue codes rather than reusing `duplicate-parent`.
3. Detect duplicate part IDs, invalid/duplicate joint IDs, invalid references, and invalid or zero axes.
4. Ensure the solver receives only validated joints, without changing its numerical algorithm.
5. Clarify units and sign conventions for each joint kind in the UI and project documentation.
6. Add reference tests for each declared joint kind and for invalid input combinations.

### B. Joint-kind semantics and motion drivers

1. Keep the existing driver support for revolute, slider and screw joints.
2. Add explicit driver/relationship validation for gear and belt ratios, direction, phase/offset and coupled motion.
3. Do not expose a joint kind as fully supported in the UI unless its residual equations, placement behavior, diagnostics and regression cases are verified.
4. Validate cylindrical, planar and ball joint degrees of freedom against reference mechanisms.
5. Avoid silently treating an unsupported driver as a valid motion input.

### C. Motion continuity and simulation result safety

1. Include angular pose change in continuity diagnostics, not only XYZ translation.
2. Detect failed or unconverged frames and stop/flag downstream frames rather than presenting them as valid.
3. Report when requested swept samples exceed the configured cap; never imply that capped sampling is exhaustive.
4. Keep a stable immutable baseline for simulation and make applying a frame to the project an explicit operation, with a reliable restore-to-baseline path.
5. Add tests for angular discontinuities, failed frames, range validation, branch changes and repeatability.

### D. Collision detection accuracy and reporting

1. Keep mesh/BVH as the fast broadphase/narrowphase path for interactive feedback.
2. Clearly label mesh collision and swept mesh checks as approximate.
3. Keep exact OCCT static B-rep checks as a separate exact-position result.
4. Add motion-path B-rep checking only as an opt-in, bounded refinement; it must not block ordinary viewport interaction.
5. Report unchecked parts (no B-rep), invalid B-reps, per-pair calculation errors and capped workloads explicitly.
6. Add regression cases for rotated geometry, containment, near-contact tolerance, high aspect ratio parts and motion-path tunneling.

### E. Assembly graph integrity and project lifecycle

1. Validate assembly parent references, cycles, duplicate assembly IDs, duplicate part membership and orphan references.
2. Validate joint graph references when parts are removed, regenerated or imported.
3. Preserve joints when safe; otherwise mark affected joints invalid with actionable diagnostics rather than silently dropping them.
4. Recompute assembly poses after source part/sketch changes and distinguish invalid references from solver non-convergence.
5. Add save/load round-trip tests for nested assemblies, joints, driver settings and simulation baseline metadata.

### F. User interface and acceptance

1. Show an assembly tree with nested membership, joint endpoints, joint kind and validation state.
2. Show per-joint diagnostics and connected-component/loop information.
3. Provide a motion timeline with play/pause/step controls, driver units, current frame status, angular and linear continuity, and collision markers.
4. Provide separate counts for mesh contacts, swept mesh warnings, exact OCCT interference, calculation errors and unverified parts.
5. Make the simulation baseline/restore/apply actions explicit and safe.
6. Preserve current Sketch, Feature Tree, OCCT and viewport functionality.

## Recommended implementation order

1. **Validation layer (low risk):** complete assembly/joint validation and precise issue codes; add tests. Do not alter solver equations.
2. **Motion result contract:** add angular continuity, frame validity and sampling-cap diagnostics; preserve current solver and frame-seeding behavior.
3. **Simulation UI safety:** immutable baseline, explicit apply/restore, timeline controls and clearer collision labels.
4. **Assembly graph integrity:** nested assembly validation and lifecycle handling for part changes/removal/import.
5. **Collision reporting:** improve mesh/swept diagnostics and unchecked-part accounting.
6. **Optional exact motion-path refinement:** bounded OCCT checks on selected critical frames/intervals, clearly distinguished from continuous exact collision detection.
7. **Reference validation:** test representative elevator and escalator assemblies, not only generic linkage fixtures.

## Acceptance criteria

- Existing four-bar, multi-loop, singularity, branch-continuity, mesh-sweep and OCCT contact tests continue to pass.
- No rewrite or replacement of `solveAssemblyKinematics`, Sketch solver, or current OCCT runtime.
- Every invalid joint/assembly reference produces a specific actionable diagnostic before any project mutation.
- Motion results expose both translational and angular continuity and explicitly identify failed/capped frames.
- Scrubbing a simulation does not silently overwrite the project baseline; apply and restore are explicit.
- Mesh and exact OCCT results are never conflated; excluded/unverified geometry is visible.
- Nested assembly and joint persistence round-trips are covered by regression tests.
- Final CI, OCCT browser smoke tests, Android build and production deploy pass on the final `main` commit.
