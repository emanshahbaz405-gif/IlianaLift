# Assembly motion control and failed-frame safety — 2026-12-21

## Existing behavior reviewed

The existing motion driver supports revolute, slider and screw joints, samples up to 180 frames, seeds each solve from the prior converged pose, reports continuity and collision diagnostics, and keeps preview separate from project mutation. The numerical kinematics solver and its QR least-squares implementation are retained.

## Safety gaps corrected

- A non-converged solve could return a speculative candidate pose in the frame payload. That candidate is no longer exposed as a preview or an applicable pose.
- The first failed frame is marked `failed`; the last converged pose is retained as its visible geometry.
- All later frames are marked `blocked` and are not solved from an invalid or speculative state.
- Failed and blocked frames cannot be applied to the project; the UI continues to allow explicit restoration of the original baseline.
- Collision and swept-path diagnostics are not generated from an unconverged candidate.
- Non-finite frame counts now produce a clear validation error instead of silently producing an empty sequence.
- UI labels distinguish solved, failed and blocked frames, and explain that the displayed geometry is the last valid pose.

## Acceptance and regression

- A broken driver reference must fail safely and preserve the source pose for every remaining frame.
- Frames after the first failure must be blocked deterministically.
- A valid reference motion must continue to solve every frame and remain applicable.
- Existing planar four-bar, multi-loop, singularity, branch-continuity, joint-reference, swept collision and OCCT tests remain in place.
- No rewrite of the kinematic solver, Sketch solver, or OCCT engine is included.
