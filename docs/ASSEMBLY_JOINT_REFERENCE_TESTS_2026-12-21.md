# Assembly joint reference tests — 2026-12-21

## Scope and implementation review

The current CadJoint model exposes ten kinds: fixed, revolute, slider, distance, cylindrical, screw, gear, belt, planar and ball. The existing spatial solver has reference mobility expectations for the eight single-joint types whose mobility can be measured independently. Gear and belt are treated as coupled shaft constraints and are verified with explicit angular-ratio and phase fixtures instead of being assigned a misleading standalone mobility value.

## Reference coverage added

- Spatial single-joint mobility: fixed (0), revolute (1), slider (1), distance (5), cylindrical (2), screw (1), planar (3), ball (3).
- Gear coupling: positive and negative signed ratios, nonzero phase, and external-gear counter-rotation.
- Belt coupling: positive ratio for same-direction/open-belt behavior and negative ratio for opposite-direction/crossed-belt behavior.
- Both applyCadJoints and solveAssemblyKinematics paths are checked against the same absolute-angle relation:
  childAngle + ratio × parentAngle = phase.
- Zero and non-finite gear/belt ratios are rejected before the numerical solver.

## Defect corrected

The previous implementation mixed a relative child-to-parent twist with an absolute parent angle in the transmission equation. The application path also built the coupled child rotation in a different frame from the solver. Both paths now use the same local-axis twist convention and signed-ratio/phase relation. The existing nonlinear solver architecture, QR least-squares path, Sketch solver and OCCT runtime are unchanged.

## Explicit model boundaries

The current joint schema stores a signed scalar ratio and phase value; it does not store gear tooth counts, pitch radii, pulley pitch diameters, belt path geometry, belt tension, backlash, tooth contact, slip or elastic deformation. Therefore the reference cases validate the ideal angular coupling only. Positive and negative belt ratios represent the two angular direction conventions; the system does not yet infer open/crossed routing from pulley positions. These omissions must not be presented as physical gear-tooth or belt-path validation.

## Acceptance criteria

1. Every supported single-joint kind above reports its reference spatial mobility and converges from an exact reference pose.
2. Gear and belt signed ratios and phase offsets produce the same result in joint application and numerical solving.
3. Invalid transmission ratios are rejected before solver execution.
4. Existing four-bar, multi-loop, singularity, branch-continuity, swept-mesh and OCCT contact regression suites remain unchanged and continue to pass.
5. No solver rewrite or replacement is introduced.
