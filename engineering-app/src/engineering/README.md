# React engineering core

This is the portable engineering core hosted by the standalone React/Vite application. It is not a Floot runtime package.

## Integrated capabilities

- Central elevator/escalator project model, revisions, parameter expressions, and named engineering parameters.
- Elevator and escalator preliminary design engines and equipment catalogs.
- Parametric lift envelopes, editable component definitions, drawing generation, and DXF export.
- CAD kernel operations based on Three.js and three-mesh-bvh, including profile geometry, sketch sampling, numerical sketch constraints, assembly joints/kinematics, and mesh interference checks.
- Sketch curves including arcs and rational B-splines/NURBS sampling.
- Feature dependency graph, cycle/missing-input checks, suppression, recompute ordering, and rollback on a failed recompute.
- Persistent topology identity and OCCT topology evolution reconciliation.
- OCCT worker operations, including sketch solids, Boolean, Hole, Loft, Sweep, Fillet/Chamfer, Shell, Pattern, Offset, transforms, STEP/B-rep/STL operations, inspection, sectioning, and drawing export where supported by the worker.
- CAD interchange and engineering project archives, DXF, IFC4, OBJ, BOM, Modelica, and URDF export/import pathways.
- Assembly, sketch, feature-tree, analysis, design-review, manufacturer-evidence, sheet-metal, equipment-group, and shaft configuration panels.

## React application entry points

- `src/pages/CadWorkspacePage.tsx` retains the existing parametric lift workspace and opens the advanced workbench.
- `src/pages/AdvancedCadWorkbench.tsx` composes the migrated engineering model, viewport, sketch/assembly tools, feature tree, analysis, and interchange panels.
- `src/components/cad/` contains the migrated React CAD panels.
- `public/workers/` serves the OCCT and IFC workers from the React application's own static assets.
- `src/engineering/index.ts` is the central export surface for the engineering core.

The legacy source paths under `floot-app/` are intentionally retained as migration references. They are not the runtime entry point for the React application.

## Important boundaries

- OCCT worker code is served locally, but its current `occt-wasm` JavaScript/WASM runtime is still loaded from jsDelivr. A fully self-hosted runtime requires bundling and pinning the matching JS/WASM artifacts.
- Sketch curve sampling and numerical constraint solving do not imply a complete commercial-grade sketch solver.
- The engineering calculations and geometric checks are preliminary aids. They do not certify compliance or replace manufacturer data, installation-specific engineering, structural verification, or review by a qualified engineer.
- React authentication and project persistence use the Cloudflare API adapter in `src/lib/api.ts`, `src/auth/AuthProvider.tsx`, and `src/lib/projects.ts`. The configured API is the Worker `ilianalift-api`; the Worker stores application records in D1 through its `DB` binding.
- Historical files under `engineering-app/supabase/` are not the active React auth or project adapter. Do not run their migrations or connect them to another Supabase project. They are retained as legacy artifacts pending a separately approved cleanup.
- The API base URL is controlled by `VITE_API_BASE_URL`. Local development must explicitly point to a local Worker; the current fallback remains the deployed `workers.dev` API for compatibility and must not be mistaken for an isolated local environment.
- No build, test, browser validation, CI run, merge to `main`, or deployment was performed as part of this source transfer.
