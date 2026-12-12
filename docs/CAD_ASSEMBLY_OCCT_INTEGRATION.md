# CAD Assembly Integrity and Exact OCCT Interference

## Scope

This increment builds on the open Stage 5D group-transform work. It does not replace the current CAD model, Three.js viewport, assembly solver, or OCCT worker.

## Assembly edit transaction

- Fixed joints are expanded into the rigid transform group so their connected parts retain their relative placement.
- Revolute and other movable joints remain kinematic boundaries; the assembly solver resolves the edited pose against the existing connection constraints.
- Before a transform is committed, the workbench validates joint references and finite offsets, solves the assembly, and checks per-joint and closed-loop diagnostics.
- An edit with a missing/self-referential link, unsatisfied joint, or inconsistent loop is rejected without updating project parts.
- Under-constrained mechanisms remain allowed: a revolute joint is expected to retain a degree of freedom. A nonzero degree-of-freedom count alone is not treated as an error.

## Exact OCCT interference path

- The workbench can request exact checking for all parts that have persisted B-rep geometry.
- The worker reconstructs each B-rep and applies the current engineering placement before pairwise checks: uniform scale, XYZ rotations about the B-rep bounds center, then translation to the part's current model-space center.
- Pair classification uses OCCT Boolean Common volume and minimum B-rep distance. It reports volume interference, geometric contact, separated pairs, and calculation errors separately.
- A calculation error is never presented as a clear pair. Mesh-only parts are explicitly excluded from the exact B-rep pass.
- The current exact transform path intentionally rejects non-uniform B-rep scale rather than silently distorting the source solid. Group scaling is uniform in the current viewport.
- Pairwise exact checking is capped at 3,000 pairs to bound browser memory and runtime.

## Acceptance checks

1. Invalid references and self-links block an assembly edit.
2. Contradictory fixed-joint constraints are rejected.
3. Existing fixed-link and external-revolute reference cases remain solvable after rigid group edits.
4. OCCT smoke tests classify overlap, separation, face contact, edge contact, vertex contact, and sub-volume-tolerance contact.
5. Placement regression verifies that moved and uniformly scaled B-reps are checked at their current assembly positions.
6. TypeScript, lint, unit tests, production build, and the real-browser OCCT workflows must pass on the final PR head.

## Engineering limitations

This is exact B-rep checking for the persisted OCCT-backed subset, not a universal exact check for every mesh-only catalog component. It is a static-position check, not continuous collision detection over an entire motion path. The existing swept mesh sampling remains a separate approximate motion-path warning. Engineering sign-off still requires reference assemblies and validation against real elevator/escalator designs.
