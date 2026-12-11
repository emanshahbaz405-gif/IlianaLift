# Engineering Core

This directory contains portable engineering modules transferred from the legacy engineering implementation into the standalone React/Vite application.

## Included capabilities
- Elevator preliminary design calculations and catalog/specification rules
- Parametric lift envelope model, editable parts, assembly checks, 2D/3D SVG views, and DXF export
- Escalator preliminary design engine
- Parametric geometric constraints
- Dimensional parameter expressions with unit handling and dependency evaluation
- Sketch Arc and rational B-spline/NURBS curve sampling
- Persistent topology identity and lineage reconciliation
- Sheet-metal bend and flat-pattern calculations/export
- Manufacturer evidence validation

## Integration boundary
These modules are isolated from Floot-specific routing, authentication, database access, and server APIs. The React application remains the host application. The existing CAD workspace is not replaced in this transfer step.

## Engineering limitations
The transferred elevator/escalator calculations and geometric checks are preliminary engineering aids, not code-compliance certification or construction drawings. Manufacturer data, applicable standards, installation tolerances, and qualified engineering review remain required. Sketch curve sampling is not itself a constrained sketch solver or a B-rep kernel.
