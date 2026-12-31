# Free hydraulic CAD source review — 2026-12-24

## Purpose

Review freely available manufacturer CAD sources for geometric reference and reusable modelling patterns while preserving the distinction between an industrial hydraulic cylinder and a certified elevator jack. No external manufacturer's dimensions, port threads, mounting details or pressure ratings are transferred to Hydronic MINI 80x5.

## 1. Conforti Oleodinamica — online CAD configurator

- Official CAD page: https://www.confortinet.com/en/modelsCAD.asp
- Official configurator: https://www.confortinet.com/en/configuratore.asp
- Formats listed by the manufacturer: DWG, DXF, STEP, IGES, Parasolid (X_T), ACIS (SAT), and PDF datasheet.
- The manufacturer states the configurator is free and does not require registration.
- Product families include ISO 6020/2 tie-rod cylinders (bore 25–200 mm, up to 160 bar), counterflange cylinders (bore 50–200 mm, up to 210 bar), ISO 6022 heavy-duty cylinders (bore 50–200 mm, up to 250 bar), servo cylinders and compact double-acting cylinders.
- Configuration inputs include bore, stroke, port type and options. The generated CAD corresponds to the selected Conforti cylinder configuration.

Engineering disposition:
- Useful for studying port orientation controls, mounting variants, seal/rod assembly patterns and CAD export workflows.
- It is an industrial double-acting cylinder product family, not a Hydronic homelift jack. Do not copy its port thread, port coordinates, wall thickness, pressure limits, mounting geometry or seal arrangement into the MINI 80x5.
- No configured STEP file has been imported into IlianaLift yet. A model must be generated for a clearly labelled reference configuration before it can be inspected or used in CAD tests.

## 2. AHP Merkle — CAD configurator and ahp.cad

- Official CAD data page: https://www.ahp.de/en/cad-data/
- Official CAD configurator: https://www.ahp.de/en/cad-data/cad-configurator/
- The manufacturer says its web configurator can generate cylinder CAD without login.
- Listed exports include SAT, STEP, IGES, DXF and DWG; PDF configuration datasheets are also available.
- PARTcommunity access requires an account. The separate ahp.cad desktop software is offered as a free download.

Engineering disposition:
- Useful for comparing cylinder family selection, dimensional configuration, port and mounting options, and neutral CAD exchange.
- The accessible product descriptions do not establish an elevator-jack-specific configuration equivalent to Hydronic MINI 80x5.
- No AHP file has been imported or treated as a substitute component.

## 3. Hidroteknik — downloadable STEP examples

- Official 3D CAD page: https://www.hidroteknik.com.tr/en/3d-cad-models
- Manufacturer describes the downloads as free ZIP archives, mostly STEP.
- Sample hydraulic cylinder: 63 mm tube, 75 mm length, 35 mm rod, 300 mm stroke, without mountings.
- Sample hydraulic power unit: 70 L tank, 7.5 kW motor, approximately 12 cc gear pump and standard Hidroteknik safety equipment.
- The page also lists pump, rod-end and accessory CAD archives.

Engineering disposition:
- The sample cylinder can be used as a neutral-format import/interchange fixture and for checking the STEP import pipeline.
- Its 63 mm tube / 35 mm rod / 300 mm stroke is not dimensionally equivalent to MINI 80x5 and must not be used as the Hydronic jack geometry.
- The 70 L / 7.5 kW power unit is not the Hydronic MHY4 600×300×640 mm, 8–35 L/min, 1.1–3.0 kW configuration; do not use it as the MHY4 envelope or port layout.
- The manufacturer download buttons route to external Google Drive ZIP files. Binary files have not yet been imported into the repository or validated in OCCT.

## 4. Hydronic source remains authoritative for MINI 80x5

- Official catalogue: https://hydroniclift.it/wp-content/uploads/2023/03/10-HOME-LIFT-COMPONENTS.pdf
- HL 10.01 Rev.08 provides the 80×5 ram/cylinder/base dimensions and leaves the d3 junction cell blank for 80×5.
- The same drawing does not provide usable pressure-port thread, port coordinates or an unambiguous outlet direction.
- The M30 designation in the MINI drawing is the ram-top attachment thread, not the hydraulic pressure-port connection.

## 4A. Project-held hydraulic source index — do not request re-upload

The following sources are already present in the IlianaLift project records or have been checked from their public manufacturer/distributor copies. Continue from these records; do not ask the user to upload the same catalogues again.

| Source already available | Relevant section/pages | Use in this project | Explicit limitation |
|---|---|---|---|
| Hydronic HL 10.01 Rev.08, MINI catalogue | Printed p.1; [official PDF](https://hydroniclift.it/wp-content/uploads/2023/03/10-HOME-LIFT-COMPONENTS.pdf) | MINI 80×5 ram/cylinder/base dimensions and overall drawing | 80×5 d3 blank; lower pressure-port thread/seal/bore/centre/orientation not published |
| Hydronic HL 04.06 Rev.D, spare parts | [official PDF](https://hydroniclift.it/wp-content/uploads/2023/04/4-SPARE-PARTS-AND-COMPONENTS.pdf) | Hose pressure/burst/bend-radius reference and cylindrical BSP family | Flow table begins at 50 L/min; not a direct MHY4 8–35 L/min selection |
| Hydronic HL 04.07 pages | Same spare-parts PDF | Rupture-valve codes and mounting variants; twin-jack synchronisation | Not a dimensioned MINI 80×5 lower-port interface |
| Hydronic MHY4 power-unit data | HL 10.02 in official MINI catalogue | 8–35 L/min flow range and power-unit outlet options | Power-unit outlet must not be mistaken for jack port |
| KLEEMANN KZA 80×5 | [PDF p.85](https://liftlift.ru/images/tovar/katalog_08.pdf#page=85) | Independent elevator-jack envelope/side-port comparison | Not Hydronic; no interface transfer |
| GMV 1001 SL 80×5 Rev.02 | [official drawing](https://www.gmv.it/TECAREA/Oleo/CT/DOC-03/03_031-02-EN.pdf) | Independent 80×5 jack comparison and FIN/FRR/AIR labels | Not Hydronic; port thread/centres not dimensioned |
| Gates G2 / 2SN | [manufacturer page](https://www.gates.com/gb/en/fluid-power/hydraulic-hose-and-couplings/wire-braid-hose-couplings-and-assemblies.p.4657-000000-000013.html) | DN10/DN12 hose-family candidates and matching Gates coupling families | No final hose assembly approved |
| Parker 301SN / CAT 4400 | [manufacturer catalogue](https://www.parker.com/content/dam/Parker-com/Literature/Polymer-Hose-Division-Europe/Catalogs/4400_Rubber-Hydraulic/Parker-Hydraulic-Hoses--Fittings-and-Equipment-Catalogue-CAT_4400_UK.pdf) | Independent DN10/DN12 candidate family and Parker fitting series | Keep Parker hose/fittings as a separate validated assembly |
| Conforti, AHP Merkle, Hidroteknik | Sections 1–3 above | Generic industrial-cylinder CAD discovery | Not elevator-jack equivalents; no configured STEP imported |

The Hydronic official catalogue hub is also recorded at https://hydroniclift.it/cataloghi/. The spare-parts PDF is a project source, not a missing user upload. The only outstanding evidence is the exact Hydronic MINI 80×5 jack-side port interface and a compatible hose assembly/order configuration.

## 5. CAD integration rules

1. Keep external models under a distinct manufacturer/configuration identity and mark them reference-only.
2. Do not merge an industrial cylinder's port metadata or pressure rating into the Hydronic MINI 80x5 record.
3. Before import, retain the original vendor file, source URL, product code, configuration summary, units and revision.
4. After import, validate units, bounding box, body count, solid validity, face/edge counts and orientation in the OCCT pipeline.
5. The hydraulic route remains blocked until both endpoint ports and hose dimensions, bend radius and working pressure are source-backed.
6. The current CAD implementation checks hose centerline clearance against equipment envelopes when a route is supplied; this does not certify pressure drop, fatigue, minimum bend radius, clamp spacing or EN 81 compliance.

## Status

This review identifies three official open CAD sources and their safe engineering use. It does not claim that a vendor STEP archive has been imported. The next safe CAD task is to obtain a sample STEP through the official Conforti or AHP configurator (or Hidroteknik's direct ZIP), inspect it in OCCT, and keep it isolated as an import fixture rather than a Hydronic substitute.


## 6. Elevator-jack comparisons discovered after the original review — 2026-12-31

### KLEEMANN KZA 80×5

Public copy of the KLEEMANN Modernisation Catalogue, Simple KZA Jacks, printed p.83 / PDF p.85:
- Ram 80×5 mm; pressure area 50.27 cm².
- Cylinder OD 114.3 mm, wall 4 mm; head OD 138 mm.
- Max permissible cylinder pressure 47.7 bar.
- Side-port arrangement: upper inlet offset 504 mm, lower connection 818 mm, evacuation outlet 68 mm.
- M30 is the piston plug screw thread, not a fluid-port thread.

This is a lift-jack comparison, not the Hydronic MINI 80×5 geometry (Hydronic cylinder OD/wall 100/5 mm). The KLEEMANN port offsets and M30 callout are not transferable.

Source mirror: https://liftlift.ru/images/tovar/katalog_08.pdf#page=85

### GMV 1001 SL 80×5

Official GMV drawing 03.031.EN Rev.02 (2020-02-25) includes a direct-lateral 80×5 variant:
- Ram Ø80 × 5 mm; cylinder OD 101.6 mm, wall 3.6 mm.
- Drawing labels FIN up/down, FRR fluid recovery fitting and AIR air bleeder.
- The drawing does not dimension fluid-port threads, bores, seals or exact centre coordinates; M30 is a separate drawing dimension, not a proven inlet thread.

This is another elevator-jack comparison, not Hydronic MINI 80×5. Keep it separate and do not transfer the interfaces.

Official drawing: https://www.gmv.it/TECAREA/Oleo/CT/DOC-03/03_031-02-EN.pdf

