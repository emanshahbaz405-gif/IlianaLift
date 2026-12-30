# Manufacturer source validation — 2026-12-30

This report records manufacturer evidence checked against the engineering model. It deliberately separates published dimensions, reconstructed geometry, reference-only data and items that remain blocked. A catalogue table is not an approval to manufacture or commission an elevator/escalator.

## 1. Hydronic MINI 80x5 jack — port remains unresolved

### Primary source checked
- Publisher: Hydronic Lift S.r.l.
- Document: HL 10.01, Rev.08, dated 2023-03.
- URL: https://hydroniclift.it/wp-content/uploads/2023/03/10-HOME-LIFT-COMPONENTS.pdf
- Relevant page: printed page 1, MINI jack table and dimensioned side/foot-plate drawing.

### Published 80x5 data
- Ram: Ø80 mm, wall 5 mm, effective area 5,027 mm², structural area A1 955 mm².
- Cylinder: outside diameter 100 mm, wall 5 mm, bc 113 mm, d2 110 mm.
- Foot plate: A 300 × B 160 mm, hole spacing C 250 mm and E 110 mm, F Ø22 mm, central hole Ø25 mm, thickness 20 mm.
- Overall allowance: stroke + 235 mm.
- Maximum static pressure: 5 MPa (50 bar); damping stroke 35 mm.
- The upper ram fixing thread shown as M30 is the ram/car-frame connection, not a hydraulic port thread.

### Port decision
The manufacturer table leaves the JUNCTION d3 cell blank for 80x5. It lists d3 = 110 mm for 80x7.5 and 80x12, but those values must not be copied to 80x5. The drawing shows a lower junction/connection assembly but does not publish a usable port centre coordinate, thread, sealing form, bore, connector projection or installation orientation for the 80x5 pressure connection.

**Decision:** keep the 80x5 pressure port at position=null and connector=null. Do not generate a hose route, select a fitting or declare the port confirmed. The existing CAD model correctly marks it unresolved.

### Power-unit connection distinction
The same Hydronic catalogue's MHY4 power-unit drawing (HL 10.02 Rev.D, 2015-09) lists power-unit hose-connection alternatives M30×2 male, BSP 1/2 in male and BSP 3/4 in male. It also gives 8–35 L/min pump-flow and 1.1–3 kW motor-power ranges. These callouts point to the MHY4 power-unit connection, not the MINI 80x5 jack port. They do not prove which connector fits the jack.

Hydronic's technical assistance contact is +39 0332 773134 and hydronic@hydroniclift.it. A written order-specific drawing/confirmation is still required for the jack port and matching hose end.

## 2. Donghua C-13T-14.29 escalator step chain

### Primary manufacturer source checked
- Manufacturer: Hangzhou Donghua Chain Group Co., Ltd.
- Part: C-13T-14.29.
- Catalog: https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf
- Manufacturer CAD listing: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS%3ATP01005001002002&Product=50-21092015-088647
- Independent matching catalogue table: https://pti.eu/pdf/chains/Conveyor%20Chains/Escalatorstep.pdf

### Published C-13T row
| Parameter | Value |
|---|---:|
| Pitch | 68.40 mm |
| Roller OD max | 32.0 mm |
| Width between inner plates | 20.6 mm |
| Pin diameter | 14.29 mm |
| Pin length L | 45.0 mm |
| Pin overall length Lc max | 50.85 mm |
| Bush diameters d3 / d4 | 23.5 / 28.5 mm |
| Bush length L1 max | 40.85 mm |
| Plate height h2 max | 38.5 mm |
| Plate thickness | 4.8 mm |
| Step distance | 410.4 mm |
| Links per step pitch | 6 |
| Minimum tensile strength | 127.4 kN |
| Average tensile strength | 140.0 kN |
| Mass per step | 2.30 kg |

Six pitches give 6 × 68.4 = 410.4 mm. Minimum tensile strength is not an allowable working load. Keep the C-13T values distinct from JB/T 8545—2010 ST68A; the existing engineering note records their dimensional and strength differences.

### Link solids and sprocket contact
The catalog drawings/table support a manufacturer-linked parametric reference for pitch, roller, pin, bushes and plate envelope dimensions. They do not supply a complete native side-plate contour, every fit/tolerance, material/heat-treatment specification, or a matching C-13T sprocket tooth drawing. TraceParts lists the chain model; the AP242 download was locked in the prior check and no sprocket CAD is supplied by that listing.

The JB/T 8545—2010 scanned standard is already transcribed in docs/JB-T8545-2010_ESCALATOR_CHAIN_SPROCKET_REFERENCE.md. Its pitch-circle relation is usable, but the scanned tooth-form r_e limits are internally contradictory in their min/max labels. Do not synthesize a manufacturing tooth profile from those equations. The current solver's tooth pitch points and phase checks are not B-rep teeth or verified flank contact.

**Decision:** C-13T manufacturer data is now also registered in the shared manufacturer reference catalog, the kinematic profile explicitly records six links per step pitch, and each left/right link pitch reference carries Donghua source metadata. These references intentionally remain zero-volume kinematic points, not fabricated link solids. Chain link count for a complete loop must continue to be derived from its measured/approved loop path. No arbitrary tooth count or production tooth contour is approved. A complete B-rep link and sprocket pair still requires the native C-13T chain drawing/CAD and the mating sprocket drawing or written tooth-profile approval.

### Important 19-link distinction
Public manufacturer listings found for 17/19-link assemblies describe escalator handrail rotary/newel chains, not the C-13T step chain. The C-13T row instead specifies six pitches per step. Do not transfer a 19-link count from a handrail/newel rotary chain to the main step-chain loop. The exact 19-link component needs its own part number/drawing before it can be modeled as a separate mechanism.

## 3. Traction machine — selected Montanari MGV25M reference

### Primary source checked
- Manufacturer: Montanari Giulio & C. S.r.l.
- Selected reference code: MGV25152803B700.
- Manual: MGV25 Range Installation, Use and Maintenance, Rev11_04_2026, dated 2026-04-16.
- URL: https://www.montanarigiulio.com/wp-content/uploads/2025/06/MANUALE_MGV25_RANGE_ENG_REV11.pdf
- Relevant pages: MGV25M ratings table (printed page 13), MGV25M pulley/rope options and Figure 4 dimensional drawing (printed page 17), installation constraints (printed page 24).

### Exact reference variant
The code MGV25152803B700 appears in more than one electrical/speed row in the manual. The selected reference variant recorded in the catalog is the 210 V, 120 rpm, 5.5 kW variant:
- Rated torque 385 N·m; maximum torque 665 N·m.
- Machine mass 180 kg.
- MGV25M brake RTW350, 2 × 82 W, 207 VDC, 2 × 0.4 A, 2 × 410 N·m.
- Static load limits are direction-dependent: 3,400 kg downward, 1,800 kg upward and 1,000 kg lateral.
- Manufacturer installation: level surface tolerance 0.1 mm; M20 bolts, minimum class 8.8, specified tightening torque 410 N·m.

### Sheave options — not yet selected
The same MGV25M manual publishes several pulley/rope combinations:
- Ø210 mm, face width F106, 6.5 mm rope: 3–8 ropes at 12 mm pitch, or 9–10 at 9.5 mm pitch.
- Ø240 mm, F70, 6.5 mm rope: 3–5 at 12 mm pitch, or 3–7 at 9.5 mm pitch.
- Ø240 mm, F106, 6.5 mm rope: 6–8 at 12 mm pitch, or 8–10 at 9.5 mm pitch.
- Ø320 mm variants use 8 mm rope with F80/F115 and the pitch/count combinations listed in Table 14 of the manual.

The model must select one compatible sheave diameter, face width, rope diameter, groove count and groove pitch from the same table. The existence of a 210 mm reference option does not prove that the IlianaLift project uses that sheave. The central lift engine accepts the MGV25M catalog ID and resolves the published rated speed/power/torque when no explicit values override them. The CAD envelope now uses the Figure 4 manufacturer dimensions A=568 mm, B=303 mm for the 210/240 mm sheave variants or B=370 mm for the 320 mm variant, and overall vertical dimension 345 mm. The generated machine component carries the source ID/revision but remains a layout envelope, not a native B-rep.

### CAD/contact approval
The manual provides a dimensioned MGV25M arrangement (Figure 4) and installation constraints, but no native STEP model or full groove cross-section/rope-groove profile. It is valid manufacturer reference data for the machine family and its published configuration options; it is not a complete imported manufacturing B-rep. The central lift engine now accepts a manufacturer machine catalog ID and resolves the published rated speed, power and torque while preserving explicit user inputs. It keeps sheave geometry unselected until one exact compatible Table 14 configuration is selected.

**Decision:** MGV25M is the project's selected manufacturer reference. Do not substitute the unrelated LiftEquip PMC145-3 profile. The exact electrical variant and selected sheave configuration still require nameplate/order confirmation. Full groove contact, rope seating, machine-frame bolt pattern and assembly collision approval require the exact selected pulley drawing/CAD and project mounting coordinates.

## 4. Engineering status and release gates

- Hydraulic 80x5 jack port: unresolved; hose route blocked.
- C-13T chain dimensions: manufacturer-linked reference recorded; full link solids and matching sprocket tooth solids remain unapproved.
- Escalator sprocket tooth/flank contact: unverified; pitch-circle/phase checks are analytical only.
- MGV25M machine ratings and Figure 4 envelope: manufacturer-linked in the central calculation output and CAD layout when its catalog ID is selected; sheave configuration remains a separate required selection.
- Traction rope/sheave groove contact: not approved until the exact MGV25M sheave variant, rope construction and native groove profile are matched.
- No production release, conformity approval, or construction-ready claim is made by this report.
