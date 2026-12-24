# Hydronic source audit from shared Telegram channel — 2026-12-24

## Scope and provenance

This audit uses the indexed documents available through the shared project-resource channel and the IlianaLift project grant. The production resource index returned these files:

- `10-HOME-LIFT-COMPONENTS.pdf` — 29 pages, 31 indexed chunks.
- `10-HOME-LIFT-COMPONENTS (1).pdf` — 29 pages, 31 indexed chunks; duplicate-content copy of the preceding Hydronic catalogue.
- `4-SPARE-PARTS-AND-COMPONENTS.pdf` — 29 pages, 29 indexed chunks.

The duplicate home-lift catalogue is counted once for engineering evidence. The source pages and revisions below are retained so later CAD changes can be traced.

## 1. MINI 80x5 jack — HL 10.01 Rev.08, 2023-03

Source: `10-HOME-LIFT-COMPONENTS.pdf`, page 1.

| Parameter | Published value |
|---|---:|
| Ram diameter | 80 mm |
| Ram wall thickness | 5 mm |
| Effective ram area | 5,027 mm² |
| Cylinder outside diameter | 100 mm |
| Cylinder wall thickness | 5 mm |
| Jack junction table: A1 | 955 mm² |
| Jack junction table: i | 26.6 mm |
| Jack junction table: J × 10⁴ | 83.22 mm⁴ |
| Jack junction table: Prx | 0.0092 kg/mm |
| Jack junction table: bc | 113 mm |
| Jack junction table: d2 | 110 mm |
| Jack junction table: d3 | blank / not published for 80x5 |
| Base plate A × B | 300 × 160 mm |
| Hole spacing C × E | 250 × 110 mm |
| Drawing dimension F | 22 mm |
| e1 / u1 / h1 / s1 | 24 / 6 / 22 / 6.5 mm |
| Overall length note | Stroke + 235 mm |
| Maximum static pressure | 5 MPa (50 bar) |
| Damping stroke | 35 mm |
| Weight formula | 20 × stroke(m) + 22 kg |
| Cylinder oil volume | 5 L/m |
| Ram oil volume | 1.3 L/m |

The source table does not publish d3 for the 80x5 row. The d3=110 mm value printed for 80x7.5 and 80x12 must not be copied to 80x5. The 80 mm effective ram area is not the 100 mm cylinder outside diameter.

Existing CAD reconstruction may retain dimensions explicitly read from the dimensioned drawing, but it remains drawing-reconstructed/partial, not native STEP or certified B-rep. The M30 ram-top thread recorded in the existing catalog is the ram-end attachment and must not be confused with the hydraulic pressure-port thread.

## 2. MHY4 with EV10 3/4 — HL 10.02 Rev.D, 2015-09

Source: `10-HOME-LIFT-COMPONENTS.pdf`, page 3.

| Parameter | Published value |
|---|---:|
| Power-unit envelope | 600 × 300 × 640 mm |
| Pump flow range | 8–35 L/min |
| Motor power range | 1.1–3.0 kW |
| Fixed oil volume | 4 L |
| Maximum working oil volume | 38 L |
| Maximum total oil capacity | 42 L |
| Valve variant | EV10, 3/4 inch |
| Alternative hose connection labels | M30×2 male; BSP 1/2 inch male; BSP 3/4 inch male |

These are alternative connection labels shown on the family drawing, not proof that all three ports exist simultaneously or that one specific connector is installed on the selected order. The plan-view drawing places the hose-connection callout on the left side of the valve assembly, but does not provide usable port coordinates or unambiguous pressure/return role assignment. Keep the port coordinate and service-role fields unresolved.

## 3. Pump flow and nominal speed — HL 10.02.01 Rev.C, 2015-04

Source: `10-HOME-LIFT-COMPONENTS.pdf`, page 11.

For a 50 Hz motor, one jack and 1:1 reeving, the 80 mm jack row gives:

| Pump flow (L/min) | 8 | 12 | 16 | 23 | 30 | 35 |
|---|---:|---:|---:|---:|---:|---:|
| Nominal speed (m/s) | 0.03 | 0.04 | 0.05 | 0.07 | 0.10 | 0.12 |

The source states that indirect reeving (e.g. 1:2, 1:3) multiplies the listed speed by the reeving ratio; more than one jack divides the listed speed by the number of jacks. These are catalogue nominal values, not a substitute for the central model's calculation from actual load, efficiency, pressure, selected pump and motor.

## 4. Jack rupture valve — model 691900G06

Source: `10-HOME-LIFT-COMPONENTS.pdf`, page 22, HL 10.06.01-1/2 Rev.A, 2012-01.

- Model: 691900G06.
- Nominal oil flow: 8–23 L/min.
- Maximum static pressure: 50 bar.
- The adjustment graph uses the elevator's nominal pump oil flow.

This model's 8–23 L/min range overlaps only part of the MHY4 8–35 L/min family range. Do not silently pair the valve with pump selections above 23 L/min. The exact ordered valve configuration and connection details still need a matching drawing before CAD ports can be fixed.

## 5. Hose and fitting guidance — HL 04.06 Rev.D, 2010-04

Source: `4-SPARE-PARTS-AND-COMPONENTS.pdf`, page 8.

- The source says hose selection depends on rated pump flow and maximum permitted hose length.
- It says Hydronic standard fittings are cylindrical BSP.
- Its hose-size table starts at 50 L/min. The MHY4 flow range is 8–35 L/min, so this table does not size the hose for the current MHY4 configuration.
- The same source says the fittings at the power unit and jack must match the selected hose size.

Therefore no hose inner diameter, outer diameter, pressure rating, bend radius or hose-end fitting is populated from this table for the 8–35 L/min MHY4 selection.

## 6. Rupture-valve mounting references — limits on transfer

Sources: `4-SPARE-PARTS-AND-COMPONENTS.pdf`, pages 9, 15–16.

- Page 9 lists a 1½ inch fitting for high-flow rupture-valve table entries (e.g. 651900G02 and higher-flow entries). That is not evidence for the direct MINI 80x5 jack port or the 691900G06 fitting.
- Page 15 describes four M8 screws at 25 Nm for the illustrated FULL RANGE and TRA 200 installation cases. It is not a MINI 80x5 mounting instruction.
- Page 16 describes synchronization between two rupture valves using a copper pipe in a double-jack arrangement. It is not applicable to a single-jack design unless that architecture is explicitly selected.

## Engineering decisions unlocked by this audit

1. Preserve the existing central calculations and MINI 80x5 drawing-derived geometry; do not reinterpret 100 mm cylinder OD as the pressure bore.
2. Keep the jack pressure-port thread, position and orientation unresolved. The blank d3 cell is a hard evidence gap.
3. Keep the MHY4 port connector selection, coordinates and pressure/return mapping unresolved; the three connector labels are alternatives, not a port map.
4. Add a configuration guard: if the selected rupture valve is Hydronic 691900G06, nominal pump flow must not exceed 23 L/min. If pump flow is above 23 L/min, report a selection error and require a different documented valve configuration.
5. Do not size the 8–35 L/min hose using HL 04.06's 50–500 L/min table. Hose dimensions and bend radius remain unresolved until a suitable low-flow manufacturer specification is sourced.
6. Do not transfer FULL RANGE/TRA 200 mounting details or high-flow 1½ inch rupture-valve fittings to MINI 80x5.
7. Continue the CAD routing framework and collision tests, but do not instantiate a physical pressure/return route until both endpoint ports and hose specification are verified.

## Acceptance boundary

This audit improves source traceability and model-selection constraints. It does not certify the elevator, jack anchorage, rupture valve, hose, power unit, hydraulic circuit, or conformity with EN 81. A green software test does not replace manufacturer evidence or engineering approval.
