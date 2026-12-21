# Legacy Designer + Advanced CAD Workflow Integration

Date: 2026-12-21

## Scope

Unify the legacy elevator designer and advanced CAD workbench through the existing central engineering project model. Preserve the legacy designer's category-specific fields, finish/door selections, standards review, component tables, calculation assumptions, sheet output and quote request panel. Preserve the CAD workbench's parametric geometry, sketches, constraints, feature history, assembly, OCCT, interchange and cloud persistence.

## Changes

- Legacy designer edits now update the same central elevator parameters consumed by the CAD-derived model.
- Advanced elevator wizard edits now synchronize shared values back into the legacy profile.
- Both directions update the project atomically with one revision increment.
- Category-specific and legacy-only values are retained rather than reconstructed from a reduced parameter subset.
- The adapter intentionally preserves exact legacy loadKg values: the current central lift model represents capacity as ratedPersons × 75 kg, so freight load cannot yet be represented losslessly in that model. This limitation is explicit and tested rather than silently overwritten.
- Escalator design remains on its existing independent input type and wizard.

## Regression coverage

- Legacy input changes central dimensions, calculation output, CAD parts and plan drawing.
- CAD wizard changes update the legacy shared dimensions while preserving finish and door choices.
- Freight load values remain intact where the central persons-based model cannot encode them exactly.
- Applying lift-only parameters to an escalator project is rejected.

## Acceptance boundary

This stage integrates the two existing authoring flows; it does not yet claim full parameter-to-feature regeneration, complete drawing dimension propagation, manufacturer-certified geometry, or detailed engineering calculations. Those are subsequent stages.
