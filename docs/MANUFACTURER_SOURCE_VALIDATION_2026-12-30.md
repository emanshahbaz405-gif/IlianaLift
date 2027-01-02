# Manufacturer source validation — 2026-12-30

This report records manufacturer evidence checked against the engineering model. It deliberately separates published dimensions, reconstructed geometry, reference-only data and items that remain blocked. A catalogue table is not an approval to manufacture or commission an elevator/escalator.

## Project-held source inventory — checked before requesting any new files

This is the consolidated index of sources already in the project archive or already checked from public manufacturer/OEM sources. Reuse these records; do not ask the user to re-upload existing catalogues.

- **Hydraulic:** Hydronic HL 10.01 MINI catalogue (29-page `10-HOME-LIFT-COMPONENTS.pdf`, archive manifest); Hydronic HL 04.06/04.07 spare-parts catalogue at https://hydroniclift.it/wp-content/uploads/2023/04/4-SPARE-PARTS-AND-COMPONENTS.pdf; KLEEMANN KZA 80×5; GMV 1001 SL 80×5; Gates G2 and Parker 301SN hose catalogues; Conforti/AHP Merkle/Hidroteknik CAD discovery records. See `HYDRAULIC_MANUFACTURER_GEOMETRY_AND_PIPE_ROUTING_2026-12-23.md` and `FREE_HYDRAULIC_CAD_SOURCE_REVIEW_2026-12-24.md`.
- **Escalator chain/sprocket:** Donghua C-13T manufacturer catalogue and TraceParts listing; Dongbo 138-page general catalogue (archive manifest and message 87); SKF PHC C-13T; Bogaert GHRC-13T; PTI escalator chain catalogue; JB/T 8545—2010 (14-page extracted/reviewed record); Otis OSC Parts Catalog Ch.5 and Otis SPL 51-GAA26170D/51-9703EE. See `JB-T8545-2010_ESCALATOR_CHAIN_SPROCKET_REFERENCE.md`.
- **Other archived project catalogues:** `YaranBook1.pdf` (111 pages), `selecom book 3201and hydra plusp1.pdf` (50 pages), and `10-HOME-LIFT-COMPONENTS.pdf` (29 pages). Their page-review/OCR status is recorded in the shared archive's `catalog-page-review-log.md`.
- **Blain:** EV/KV/PU60 technical catalogues, spare-parts manual and CAD drawing acquisition history are already documented in `MANUFACTURER_CAD_IMPORT_REGISTER.md`.

**Important distinction:** a catalogue already present but lacking a native STEP, exact port interface, or dimensioned mating sprocket drawing is still an available source. Record only the specific missing engineering artifact; never describe the whole catalogue as missing and never ask the user to resend an already indexed source.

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

The JB/T 8545—2010 scanned standard is already transcribed in docs/JB-T8545-2010_ESCALATOR_CHAIN_SPROCKET_REFERENCE.md. Its pitch-circle relation is usable. The two r_e expressions are retained verbatim under the standard's separate minimum-/maximum-tooth-groove headings; public roller-chain reproductions differ in the max/min labels, so the notation remains unresolved. Do not silently swap or normalize the expressions or synthesize a manufacturing tooth profile from them. The current solver's tooth pitch points and phase checks are not B-rep teeth or verified flank contact.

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


## 5. Independent cross-checks added — 2026-12-30 follow-up

### C-13T chain dimensions: independent catalogue agreement

The Donghua manufacturer listing and PTI escalator-chain catalogue agree on the C-13T dimensional row, including 68.40 mm pitch, 32.0 mm maximum roller OD, 20.6 mm inner-plate width, 14.29 mm pin, 40.85 mm bush length and 410.4 mm step distance (six pitches). A separate SKF chain catalogue also reproduces the C-13T dimensional row. This is a useful independent cross-check of the published envelope, but it does not supply the missing side-plate manufacturing contour, fit tolerances, material/heat-treatment specification or the mating sprocket tooth drawing.

Sources:
- Donghua/TraceParts manufacturer listing: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS%3ATP01005001002002&Product=50-21092015-088647
- PTI escalator step-chain catalogue: https://pti.eu/pdf/chains/Conveyor%20Chains/Escalatorstep.pdf
- SKF chain catalogue, C-13T table: https://www.balisacr.com/wp-content/uploads/2019/07/Cata%CC%81logo-Cadenas.pdf

### C-13T sprocket: no production profile approved

A publicly accessible text of JB/T 8545-1997 describes sprocket tooth-groove geometry, axial tooth width and a rule tying tooth count to the number of chain links between attachments for Y-type attachments. This is an older edition and is not sufficient to resolve the source-notation discrepancy in the scanned JB/T 8545-2010 reference already held in this repository. It must not be used to fabricate a tooth profile or claim compliance with the 2010 edition. The mating sprocket remains blocked pending a controlled interpretation and/or manufacturer-approved sprocket drawing for the selected chain and attachment type.

Reference (historical edition only): https://www.bzxz.net/en/24960f755f8721c17.html

### Hydraulic hose: viable product family identified, no hose assembly selected

Gates G2 Wire Braid is a commercially documented EN 853 2SN / ISO 1436 2SN / SAE 100R2AT hose family. Gates lists compatible coupling families and states that hose assemblies must respect the lower working-pressure rating of hose or fitting. SAE J516 likewise states that the rated pressure of a hose assembly cannot exceed the lower rating of the hose and fitting. ISO 8434-1 covers 24-degree cone connectors for hydraulic tube/hose connections, but it does not identify the Hydronic MINI 80x5 jack port.

Hydronic's published MINI 80x5 maximum static pressure is 5 MPa (50 bar), while its MHY4 power-unit catalogue gives a broad 8–35 L/min pump-flow range. These figures are not enough to select a final hose: the actual power-unit variant, operating flow, pressure transients, fluid/temperature, route length, bend radii, fitting family and exact jack-side port must be known. A DN12 / 2SN class hose may be investigated as a sizing candidate only after flow and route calculations; it is not approved or connected in CAD. Do not copy the MHY4 M30x2 or BSP power-unit connections to the jack.

Sources:
- Gates G2 EN 853 2SN: https://www.gates.com/gb/en/fluid-power/hydraulic-hose-and-couplings/wire-braid-hose-couplings-and-assemblies.p.4657-000000-000013.html
- SAE J516 hose-fitting standard scope: https://saemobilus.sae.org/standards/j516_202111-hydraulic-hose-fittings
- ISO 8434-1:2018 connector scope: https://committee.iso.org/cms/live/live/en/sites/isoorg/contents/data/standard/06/20/62079.html
- Hydronic MINI catalogue: https://hydroniclift.it/wp-content/uploads/2023/03/10-HOME-LIFT-COMPONENTS.pdf

### MGV25M traction sheave: current official product page and rope/groove compliance

Montanari's current official MGV25M product page continues to list the MGV25M family and its 210/240/320 mm pulley options, but it does not provide a complete native groove cross-section for every pulley variant. EN 81-50:2020 includes distinct traction-sheave groove categories (V-groove and U-undercut) and different equivalent-bend factors; therefore the groove type and angle are engineering-critical inputs, not cosmetic CAD details. A generic groove must not be inferred from rope diameter or pulley diameter.

The exact sheave diameter, face width, rope diameter, rope count, rope pitch, groove type/angle/undercut, rope construction and order-specific drawing must be selected as one compatible configuration. The 210 V / 120 rpm / 5.5 kW catalog row previously recorded remains a reference variant only until the actual nameplate/order sheet is verified. Machine envelope geometry is not proof of rope-groove contact or traction performance.

Sources:
- Montanari official MGV25M page: https://www.montanarigiulio.com/en/product/gearless-en/rope/mgv25m/
- EN 81-50:2020, traction-sheave groove evaluation: https://www.normsplash.com/Samples/DIN/186564982/DIN-EN-81-50-2020-en-2.pdf

### Release status after cross-check

- Confirmed as manufacturer-linked reference: C-13T dimensional envelope and six pitches per step.
- Still unverified: C-13T plate contour/clearances, complete loop link count, sprocket tooth form and B-rep roller-tooth contact.
- Still blocked: Hydronic MINI 80x5 jack-side port, final hose DN/ends/route and fitting compatibility.
- Reference only: MGV25M machine envelope and published sheave/rope option matrix.
- Still unverified: selected MGV25M electrical variant, exact sheave/groove drawing, rope construction and actual traction/contact calculations.
- No production approval, safety certification, manufacturing drawing release or commissioning claim is made by this cross-check.


### Follow-up: 19-link reference is most consistent with a handrail rotary/newel chain

A manufacturer parts listing from Pengfei explicitly offers escalator handrail rotary/newel chains in 17/19-link versions (and a separate listing offers 17/19/21 links). A Schindler 9700 maintenance manual independently distinguishes the main handrail drive chain, secondary handrail drive chains, and the step-driving main shaft/step chain arrangement. This supports treating a 19-link rotary chain as a separate handrail/newel mechanism rather than assigning 19 links to the C-13T step chain. It does not identify the user's exact rotary-chain part number, bearing pitch circle, roller geometry or mating wheel; those remain reference-only until matched to a specific drawing or sample.

Sources:
- Pengfei handrail rotary/newel chain, 17/19 links: https://www.pfelevatorparts.com/archives/2884/
- Pengfei rotary/newel chain, 17/19/21 links: https://www.pfelevatorparts.com/archives/1611/
- Schindler 9700 operation and maintenance manual, handrail drive chain arrangement: https://file.globalso.com/file_manage/1579/20240913/schindler-9700-operation-maintenance-manual-2012.pdf

**Modeling decision:** do not change the C-13T step-chain loop to 19 links. Create a separate, not-yet-dimensioned handrail rotary/newel chain mechanism record only after its exact manufacturer/OEM part number or dimensioned drawing is identified.


## 6. Multi-supplier hydraulic component candidates integrated into the engineering catalogue

The engineering reference catalogue now contains separate, source-linked candidates from Gates and Parker, rather than assuming one supplier must provide the entire hydraulic assembly. The Engineering Catalog panel's elevator filter now displays these hydraulic hose and fitting references alongside the existing jack, valve and power-unit records.

### Gates G2 candidates

Manufacturer source: https://www.gates.com/gb/en/fluid-power/hydraulic-hose-and-couplings/wire-braid-hose-couplings-and-assemblies.p.4657-000000-000013.html

- 6G2 / DN10: ID 9.5 mm, OD 18.8 mm, maximum working pressure 33 MPa, minimum bend radius 65 mm.
- 8G2 / DN12: ID 12.7 mm, OD 21.8 mm, maximum working pressure 27.5 MPa, minimum bend radius 90 mm.
- Manufacturer states EN 853 2SN / ISO 1436 2SN R2 / SAE 100R2AT compliance and lists its own validated coupling families (e.g. MegaCrimp / Type T, by size).

### Parker candidates

Manufacturer source: https://www.parker.com/content/dam/Parker-com/Literature/Polymer-Hose-Division-Europe/Catalogs/4400_Rubber-Hydraulic/Parker-Hydraulic-Hoses--Fittings-and-Equipment-Catalogue-CAT_4400_UK.pdf

- 301SN-6 / DN10: ID 9.5 mm, OD 19 mm, maximum working pressure 33 MPa, minimum bend radius 130 mm.
- 301SN-8 / DN12: ID 12.7 mm, OD 22.2 mm, maximum working pressure 27.5 MPa, minimum bend radius 180 mm.
- Parker's catalogue lists 43/47 fitting series for the 301SN hose family. The reference record intentionally identifies a family pairing, not an individual hose-tail/crimp/end-connection SKU.

### Selection and compatibility guardrails

These are catalogue candidates, not an approved hose assembly. DN10 and DN12 have been registered to support comparison; neither has been selected for the MINI 80x5 system. Final sizing requires actual operating flow, fluid velocity, pressure peaks, duty/impulse requirements, fluid and temperature, route length, bend geometry and connection ends. The jack-side thread/seal/port remains unknown.

Do not mix Gates hose with Parker fittings, or Parker hose with Gates couplings, merely because the nominal dash size matches. Each supplier's hose, insert/socket, crimp diameter and crimp procedure must remain a validated assembly. The power-unit M30x2/BSP connections are not the jack port and must not be copied across.

### Independent C-13T cross-check

A Dongbo C-13T supplier-catalogue row has been added as a separate cross-check: it agrees on 68.4 mm pitch and 32 mm roller diameter but lists 21 mm inner width and a different breaking-load presentation. This is not sufficient to declare interchangeability with Donghua C-13T-14.29. The two records remain separate.

### Software changes in this integration

- manufacturerReferenceCatalog.ts: added new hydraulic-hose and hydraulic-fitting categories and six supplier-reference records (Gates DN10/DN12, Parker 301SN DN10/DN12, Parker 43/47 fitting family, Dongbo C-13T cross-check).
- EngineeringCatalogPanel.tsx: added hydraulic hose/fitting categories to the elevator catalog filter so these records appear in the in-app manufacturer reference list.
- manufacturerReferenceCatalog.test.ts: added regression assertions for the new records and non-interchangeability guardrails.

All new records remain reference-data-only; no hose solid, fitting solid, port mate, or routed hydraulic connection is fabricated. This is reference integration, not final component selection or a safety approval.

## 7. Priority follow-up — Hydronic jack port, hose assembly and C-13T sprocket (2026-12-30)

This section records the next engineering blockers and newly checked supplier evidence. No missing mating dimension is inferred.

### 7.1 Hydronic MINI 80x5 jack-side pressure port

**Source re-check:** Hydronic HL 10.01 Rev.08 (2023-03), printed page 1:
https://hydroniclift.it/wp-content/uploads/2023/03/10-HOME-LIFT-COMPONENTS.pdf

- The 80x5 table row publishes D=100 mm, bc=113 mm and d2=110 mm, but the JUNCTION d3 field is blank for 80x5. d3=110 mm is printed only for 80x7.5 and 80x12.
- The lower junction/connection is illustrated, but the drawing does not dimension a usable pressure-port thread, seal form, bore, port axis/coordinates, connector projection or wrench clearance.
- The M30 callout is at the upper ram attachment and is not the hydraulic pressure port.
- The M30x2 male / BSP 1/2 male / BSP 3/4 male callouts on HL 10.02 belong to the MHY4 power-unit valve assembly. They are not evidence of the MINI jack port interface.

**CAD/interface state:** `jackPressurePort.status=UNRESOLVED`; thread, sealing method, bore, coordinates, orientation and fitting SKU remain null/unset. Hose routing and connected fitting geometry remain blocked. Do not copy MHY4 connector options onto the jack.

**Required evidence to close:** current order-specific Hydronic 80x5 jack drawing or written manufacturer confirmation identifying the port thread/standard, sealing face or seat, passage diameter, port centre/orientation, and approved mating fitting. Hydronic technical assistance lists hydronic@hydroniclift.it and +39 0332 773134.

### 7.2 Hydraulic hose and fitting candidates — comparison only

Current candidate records remain in the manufacturer reference catalogue; none is a selected assembly.

| Supplier system | Hose | Published ID / OD | Max working pressure | Min bend radius | Documented coupling family |
|---|---|---:|---:|---:|---|
| Gates | G2 6G2 DN10 | 9.5 / 18.8 mm | 33 MPa | 65 mm | Gates-approved MegaCrimp / Type T family options, exact size/end must be checked |
| Gates | G2 8G2 DN12 | 12.7 / 21.8 mm | 27.5 MPa | 90 mm | Gates-approved MegaCrimp / Type T family options, exact size/end must be checked |
| Parker | 301SN-6 DN10 | 9.5 / 19.0 mm | 33 MPa | 130 mm | Parker 43 / 47 family |
| Parker | 301SN-8 DN12 | 12.7 / 22.2 mm | 27.5 MPa | 180 mm | Parker 43 / 47 family |

Sources:
- Gates G2 product/coupling family: https://www.gates.com/gb/en/fluid-power/hydraulic-hose-and-couplings/wire-braid-hose-couplings-and-assemblies.p.4657-000000-000013.html
- Gates hydraulic catalogue: https://www.gates.com/content/dam/gates/home/knowledge-center/resource-library/catalogs/hydraulic-hose-and-couplings-catalogue-en.pdf
- Parker CAT 4400 UK: https://www.parker.com/content/dam/Parker-com/Literature/Polymer-Hose-Division-Europe/Catalogs/4400_Rubber-Hydraulic/Parker-Hydraulic-Hoses--Fittings-and-Equipment-Catalogue-CAT_4400_UK.pdf

**Selection state:** `hoseAssembly.status=REFERENCE_ONLY`; DN10 and DN12 are comparison candidates, not selected. The jack port is still unresolved, and the actual pump operating point within the published MHY4 8–35 L/min range is not identified. The jack's 5 MPa value is a maximum static-pressure figure, not a complete transient/design-pressure specification. Fluid, operating temperature, duty/impulse class, pressure peaks, route length, bend geometry, exact hose end, hose-tail, ferrule/socket, crimp dimensions and complete assembly pressure rating still require verification. Do not cross-mate Gates hose with Parker fittings or vice versa without explicit written cross-compatibility approval for the exact assembly. Final assembly rating must not exceed the lowest-rated component.

### 7.3 C-13T escalator sprocket — independent source check

Additional sources checked:
- PTI escalator step-chain catalogue, C-13T row: https://pti.eu/pdf/chains/Conveyor%20Chains/Escalatorstep.pdf
- TLDrive short-pitch escalator step-chain supplier page: https://teliandrive.com/products/escalator-step-chains-short-pitch/
- Historical JB/T 8545-1997 public text: https://www.bzxz.net/en/24960f755f8721c17.html

The independent chain sources continue to corroborate C-13T chain pitch 68.4 mm, max roller OD 32 mm and step interval 410.4 mm (six pitches). They do not provide a matching C-13T sprocket drawing or complete tooth/flank geometry.

The publicly readable JB/T 8545-1997 text describes sprocket pitch-circle diameter as d=p/sin(180°/z), defines tooth-groove and axial tooth-width parameters, and states for Y-type attachments that sprocket tooth count is an integer multiple of the number of chain links between attachments. This is a historical 1997 edition, not proof of the current JB/T 8545-2010 requirements or of the attachment type fitted to this C-13T chain. It does not identify a project-specific tooth count. The 2010 scanned reference already documented in this repository has unresolved/contradictory tooth-form transcription details.

**CAD state:** `stepSprocket.status=UNRESOLVED`; tooth count, pitch diameter, root/tip diameters, groove radii/angle, axial tooth width, hub/bore/keyway, offset and attachment-specific indexing remain unset. Analytical pitch-circle equations are not a manufacturing tooth profile and do not establish roller/flank contact.

**Required evidence to close:** a dimensioned sprocket drawing or controlled CAD from the escalator OEM/chain supplier explicitly matched to C-13T-14.29 and the actual attachment type; alternatively, a controlled current standard copy plus manufacturer confirmation of all chain-to-sprocket interface dimensions. Do not choose an arbitrary tooth count or infer it from the 68.4 mm chain pitch alone.

### 7.4 Explicit release gates

- Hydronic 80x5 port: `UNRESOLVED` — no connector or hose route.
- Gates/Parker hoses and fittings: `REFERENCE_ONLY` — no final DN, SKU, crimp or assembly approval.
- C-13T sprocket: `UNRESOLVED` — no tooth count or production B-rep.
- Chain C-13T dimensions and six pitches per step remain manufacturer-linked reference data; they do not resolve sprocket geometry.
- No manufacturing drawing, safety/conformity approval, production release or commissioning claim is made by this follow-up.

## 8. Supplier follow-up research — interface evidence and catalogue discrepancies (2026-12-31)

### Hydronic drawing request route
Hydronic's official technical-assistance page confirms English/Italian support and publishes hydronic@hydroniclift.it and +39 0332 773134. Its contact page offers a direct email/contact form. No public supplemental 80x5 jack-port drawing was found in this search. The existing unresolved state remains unchanged; a request for the order-specific 80x5 drawing and a written port specification is the only reliable close-out path.
Sources:
- https://hydroniclift.it/en/services/
- https://hydroniclift.it/en/contacts/
- https://hydroniclift.it/wp-content/uploads/2023/03/10-HOME-LIFT-COMPONENTS.pdf

### Parker 301SN fitting-series discrepancy — correction to the reference record
A further source comparison found differing Parker catalogue tables:
- Parker CAT 4400.1/UK stainless fittings catalogue table lists 301SN with fitting series 43/47.
- Parker CAT 4400/UK catalogue table lists 301SN with fitting series 48.
- A Parker CAT 4400/DE catalogue listing also identifies series 48 for 301SN.
Sources:
- https://test.parker.com/content/dam/Parker-com/Literature/Polymer-Hose-Division-Europe/Catalogs/4400-1_Stainless-Steel/Parker-Hydraulic-Hose-Fittings-in-Stainless-Steel-Catalogue-CAT_4400.1_UK.pdf
- https://www.parker.com/content/dam/parker/lam/catalogs/pdf/4---conectores---mangueiras---v%C3%A1lvulas---instrumentos-para-flu%C3%ADdos/6---mangueiras-e-conex%C3%B5es/04_C4400_UK_Medium_Pressure_H.pdf
- https://www.parker.com/parkerimages/euro_hpd/Catalogs/CAT_4400DE.pdf

**Correction:** the prior single-series statement "43/47" is too broad. The catalogue records now retain the discrepancy and mark the exact Parker fitting series/SKU as unresolved pending a current Parker-approved hose/fitting assembly table and exact end configuration. This does not affect the Parker 301SN hose's published DN10/DN12 dimensions, but it blocks selection of the crimp shell and hose-tail. No mixed-brand assembly is approved.

### Escalator sprocket supplier search
The supplier search found further C-13T chain catalogue sources (TLDrive and EVER-POWER) and an independent chain reference at PTI, but no publicly downloadable, dimensioned C-13T-matched sprocket drawing or validated tooth/flank profile. These are chain data sources only; they are not sprocket evidence:
- https://teliandrive.com/products/escalator-step-chains-short-pitch/
- https://hzpt.com/product/escalator-step-chain/
- https://pti.eu/pdf/chains/Conveyor%20Chains/Escalatorstep.pdf
- Donghua C-13T manufacturer CAD listing: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS%3ATP01005001002002&Product=50-21092015-088647

**Decision:** no sprocket geometry is released. Request from Donghua/TLDrive/EVER-POWER a matched sprocket drawing explicitly specifying C-13T-14.29 and the actual attachment type; ask for tooth count, pitch diameter, root/tip dimensions, groove profile, axial width, hub/bore/keyway and material/heat treatment. Until received, tooth count and B-rep remain `UNRESOLVED`.

### Hydraulic assembly sourcing controls
Gates official product pages explicitly recommend Gates coupling families for G2 and point to eCrimp for current crimp specifications. This supports Gates as a self-contained candidate assembly path, but no exact end fitting can be selected before the jack port is identified.
Sources:
- https://www.gates.com/gb/en/fluid-power/hydraulic-hose-and-couplings/wire-braid-hose-couplings-and-assemblies.p.4657-000000-000013.4657-2491.html
- https://www.gates.com/us/en/knowledge-center/engineering-applications/ecrimp-database.html

Parker 301SN also remains a viable catalogue hose candidate, but its series discrepancy above must be resolved at exact part-number level. No final hose assembly is approved.


## 9. Dongbo catalogue cross-check and current source disposition (2026-12-31)

The user's previously supplied `Dongbo-Chain-DBC-General-Catalogue (1).pdf` is registered in the shared archive (Telegram message 87). A complete public distributor-hosted copy was reviewed for the escalator and sprocket sections. The C-13T row is on printed page 107 and publishes P=68.4 mm, roller Ø32 mm, inner width 21 mm and breaking load 13,000 kgf. The sprocket contents begin at printed page 116 for standard roller chain, page 128 for double-pitch chain and page 132 for standard conveyor chain. The inspected pages 114–134 contain those generic sprocket families, not a C-13T escalator step-chain sprocket drawing.

The DBC values are now represented by a separate `dongbo-c13t-dimensional-crosscheck` catalog record. Do not merge it with Donghua C-13T-14.29: the inner width differs (21.0 vs 20.6 mm). The DBC 13,000 kgf figure converts to approximately 127.49 kN, numerically close to Donghua Qmin 127.4 kN, but the DBC table does not identify its result as the same minimum-strength test basis. Neither value is an allowable working load.

The standard's printed tooth-groove equations retain their source-specific notation hold. Public roller-chain reproductions differ in the max/min labels for the two r_e expressions; preserve the JB/T expressions verbatim under their two profile-case headings and do not silently swap or normalize them. No production tooth contour is generated.

The 19-link item remains a separate handrail rotary/newel-chain reference and is not assigned to the C-13T step-chain loop. The C-13T manufacturer row states six pitches per step.

**Current status:** C-13T chain data are reference-backed; sprocket tooth count/profile/B-rep and real flank contact remain `UNRESOLVED`. No APK, Production deployment or manufacturing release was performed.

Sources:
- Dongbo General Catalogue: https://meggroup.com.au/wp-content/uploads/sites/2/2023/07/Dongbo-Chain-DBC-General-Catalogue.pdf
- JB/T 8545—2010 public text: https://www.bzxz.net/bzxz/150442.html
- Public formula cross-check: https://patents.justia.com/patent/7534182 and https://www.yeyulingfeng.com/wendang/91874657.html


## 10. Independent 80×5 elevator-jack comparisons and previously supplied spare-parts file (2026-12-31)

### KLEEMANN KZA 80×5 — side-port arrangement reference

A public copy of the KLEEMANN Modernisation Catalogue was inspected at PDF page 85 (printed page 83), Simple KZA jacks. The KZA 80×5 table gives:
- Ram Ø80 mm, wall 5 mm, pressure area 50.27 cm².
- Cylinder OD 114.3 mm, wall 4 mm; head OD 138 mm.
- Maximum permissible cylinder pressure 47.7 bar.
- Piston plug screw thread M30.
- The drawing labels the upper side inlet offset 504 mm, lower side connection offset 818 mm and evacuation outlet offset 68 mm.
- The footnotes say the oil inlet may be at the upper part when the machine room is at the top; an evacuation outlet is added only when the only inlet is at the upper part.

This is a valuable side-port layout comparison because the ram is also 80×5. It is not the Hydronic MINI jack: KLEEMANN's cylinder OD/wall are 114.3/4 mm, versus Hydronic's 100/5 mm. The KLEEMANN drawing does not provide usable fluid-port thread, bore, sealing form or connector projection. M30 is explicitly the piston plug screw thread, not the hydraulic port. Do not transfer the 504/818/68 offsets or M30 to Hydronic.

Source: https://liftlift.ru/images/tovar/katalog_08.pdf#page=85 (public mirror of KLEEMANN Modernisation Catalogue).

### GMV 1001 SL 80×5 — independent direct-lateral elevator jack

GMV's official one-page drawing 03.031.EN Rev.02 (25-02-2020) includes an 80×5 variant:
- Ram Ø80 mm × 5 mm.
- Cylinder OD 101.6 mm, wall 3.6 mm.
- Drawing values: Gc=142 mm, T=150 mm, Li=240 mm, B=130 mm, F=80 mm, P=150 mm, Ch=46 mm, M=M30.
- Jack weight Qp0=36 kg and additional weight Qp1=21 kg/m.
- Support plate: height 300 mm, mounting-hole spacing 250 mm, 4 × Ø22 holes, drawing dimensions 100/20/10 mm.
- Fluid interfaces are identified as FIN up/down, FRR (fluid recovery fitting) and AIR (air bleeder).

The GMV drawing does not dimension the fluid-port thread, bore, seal form or exact port centre coordinates. Its M30 callout is a separate drawing dimension and is not proven to be the fluid-inlet thread. Its cylinder envelope differs from Hydronic MINI 80×5 (101.6×3.6 versus 100×5 mm). It is a comparison-only reference, not a substitute or interface source for Hydronic.

Official source: https://www.gmv.it/TECAREA/Oleo/CT/DOC-03/03_031-02-EN.pdf

### Comparative disposition

| Reference | Ram | Cylinder OD / wall | Port information | Use in IlianaLift |
|---|---|---|---|---|
| Hydronic MINI 80×5 | 80×5 | 100 / 5 mm | Lower junction shown; port thread/bore/seal/orientation unresolved | Selected reference |
| KLEEMANN KZA 80×5 | 80×5 | 114.3 / 4 mm | Upper/lower side connection offsets and optional evacuation outlet; no port thread/bore | Comparative layout only |
| GMV 1001 SL 80×5 | 80×5 | 101.6 / 3.6 mm | FIN up/down, FRR, AIR labels; port threads/centres not dimensioned | Comparative layout only |

All three share the nominal 80×5 ram size, but their cylinder envelope and lower/side interface designs differ. A shared ram size does not establish interchangeable cylinders, port interfaces or mounting geometry. The two comparison records have been added to the manufacturer reference catalog with `reference-data-only` status and regression coverage.

### Previously supplied `4-SPARE-PARTS-AND-COMPONENTS.pdf`

Prior conversation records confirm this 29-page Hydronic file was processed on 2026-12-24 (29 text sections) and reviewed for the following pages:
- p.8 / HL 04.06 Rev.D (04-10): hose selection table; 1, 1¼, 1½ and 2 inch hoses, cylindrical BSP standard fittings, test pressure 250 bar, burst pressure 400 bar and bend radii 150/420/500/630 mm. Its flow table starts at 50 L/min and extends to 500 L/min; it does not cover MHY4's 8–35 L/min range.
- p.9 / HL 04.07-1/8 Rev.E (11-04): rupture-valve selection table. Codes 651900G02 and 651900G21/31 list reaction-flow ranges 50–285 and 150–485 L/min with 1½ inch fitting size. These are not the MINI rupture valve 691900G06 and do not define the MINI 80×5 jack port.
- p.15 / HL 04.07-7/8 Rev.E (09-09): rupture valve mounting instructions specify four M8 screws and 25 Nm; FULL RANGE jacks mount on a welded cylinder block and TRA 200 uses the cylinder bottom plate with an 18 mm spacer. The page illustrations show FULL RANGE, telescopic and TRA 200 arrangements, not a dimensioned MINI 80×5 interface. The general M8 instruction must not be interpreted as proof of MINI mounting-hole geometry.
- p.16 / HL 04.07-8/8 Rev.D (06-02): double-jack rupture-valve synchronization uses a copper pipe up to 10 m with adapter No.1; the note prohibits crushing/contraction. This is a double-jack synchronization detail, not the MINI single-jack lower pressure-port drawing.
- A full-text search of the public 29-page PDF found no dimensioned MINI 80×5 port thread/bore/seal/centre-coordinate drawing.

This file is not part of the four-PDF archive manifest for archive run 52057655503, and its original Telegram message ID/hash is not preserved in the accessible manifest. However, the same official 29-page Hydronic PDF is publicly accessible at the source URL below; its full text was reopened and re-reviewed online during this audit. The original upload identity/hash remains a provenance gap, but the technical pages no longer depend solely on old conversation notes and there is no need to ask the user to upload it again.

### Free manufacturer CAD libraries — valid as generic reference only

- Conforti Oleodinamica: official configurable hydraulic-cylinder CAD and PDF downloads in DWG/DXF, STEP, IGES, Parasolid and ACIS; its catalogue is industrial ISO 6020/2 and ISO 6022 cylinders, not an elevator-jack interface. https://www.confortinet.com/en/modelsCAD.asp
- AHP Merkle: official CAD configurator supports downloadable STEP/IGES/SAT/DXF/DWG and PDF; no login for configurator-generated models, while Partcommunity is a separate login-based route. https://www.ahp.de/en/cad-data/cad-configurator/
- Hidroteknik: free STEP sample cylinder (63×75, 35 mm rod, 300 mm stroke) and power-unit sample; these are generic industrial samples, not MINI 80×5 elevator-jack models. https://www.hidroteknik.com.tr/en/3d-cad-models

These free CAD generators are useful for generic component and format validation, but their generated cylinders must not be inserted as the Hydronic jack or treated as port-interface evidence.



## 11. Independent SKF C-13T data and Otis OEM sprocket references (2026-12-31)

### SKF Conveyor Chains — PHC C-13T

A second manufacturer catalogue was found and reviewed: SKF Conveyor Chains, Escalator Step Series, printed page 59 (catalogue dated 2009-06-06). Its PHC C-13T row publishes:
- P=68.40 mm, roller Ø32.0 mm, inner width 20.6 mm, pin Ø14.29 mm.
- Bush d3=23.5 mm, d4=28.5 mm, L1=40.85 mm.
- Pin L=44.9 mm and Lc=50.75 mm.
- Plate h2=38.5 mm, thickness T=4.80 mm, step distance Le=410.4 mm.
- Qmin=127 kN, Q0=140 kN, q=2.30 kg/m.

Compared with Donghua's C-13T-14.29 record, most dimensions match, but SKF prints L/Lc 0.1 mm shorter and Qmin 0.4 kN lower. The q fields are not equivalent: SKF labels q as kg/m while Donghua labels q as kg/step. These supplier records remain separate; no averaging or silent normalization is allowed. The SKF page has a chain drawing, not a mating sprocket drawing. Its general advice that larger sprockets and odd tooth counts can improve chain operation/wear is guidance only, not a C-13T-specific tooth count.

Source: https://cdn.skfmediahub.skf.com/api/public/0901d1968028f41e/pdf_preview_medium/0901d1968028f41e_pdf_preview_medium.pdf#page=61

### Otis OEM step-chain sprockets — comparison, not C-13T match

The Otis OSC Parts Catalog Ch.5 (printed pages 140–141) lists genuine step-chain sprocket parts:
- GO195JV1: 16 teeth, reference OD 699 mm, overall width 48 mm; 506/506 SL.
- GO195JC4: 16 teeth, reference OD 699 mm, inside diameter 350 mm, overall width 53 mm; 506/506 SL.
- GO195BN1: 20 teeth, reference OD 866 mm; J/UB/UBSL.
- 195EW1, 195DF1/2, 195BX1/2 and A195EW1/A195DF2: 20-tooth variants, reference OD 897 mm, for R/RB/RBC families.
- 195FX1: 16-tooth tension-carriage sprocket, reference OD 724 mm.

Otis SPL 51-GAA26170D pages 3 and 6 include exploded views of the sprocket assemblies and part callouts (GO195JC1/GO195JV1 and GO195JE1/GO195JD1). These are genuine OEM assembly illustrations, but not dimensioned manufacturing drawings. The Otis catalog does not identify a 68.4 mm pitch / 32 mm roller C-13T interface and does not provide the tooth-root/flank geometry, bore/keyway or hub dimensions required to reproduce a C-13T sprocket. The Otis values must not be used to assign a tooth count or diameter to the IlianaLift C-13T model.

Sources:
- Otis OSC Parts Catalog Ch.5: https://otiswave.otis.com/Documents/CAT/OSC%20Parts%20Catalog%20Ch.%205%20Escalator%20Parts.pdf#page=141
- Otis SPL 51-GAA26170D: https://otiswave.otis.com/Documents/SPL/51-GAA26170D.pdf#page=3
- Otis SPL 51-9703EE: https://otiswave.otis.com/Documents/SPL/51-9703EE.pdf#page=3

### C-13T sprocket search outcome

Searches for the exact combination C-13T / 68.4 mm pitch / 32 mm roller / 14.29 mm pin did not return an OEM-matched sprocket drawing or free native CAD file. Publicly available Otis sprocket records are for other escalator families and cannot be substituted. TraceParts lists the Donghua C-13T-14.29 chain CAD selector, but the available result does not provide an openly downloadable mating sprocket model. The selected C-13T sprocket remains `UNRESOLVED`.



## 12. Bogaert escalator-chain cross-check and current hydraulic CAD route status (2026-12-31)

### Bogaert Transmission — GHRC-13T

The Bogaert C-series conveyor-chain catalogue includes a dedicated Escalator Step Chains section at printed page C78. It lists GHRC-13T with:
- P=68.40 mm, roller Ø32.0 mm, inner width 20.6 mm, pin Ø14.29 mm.
- L=44.9 mm, Lc=50.75 mm, bush diameters 23.5/28.5 mm, L1=40.85 mm.
- Plate height 38.5 mm, thickness 4.8 mm, step distance 410.4 mm.
- Qmin=127.4 kN, Q0=140 kN, q=2.30 kg/m.

This independently corroborates the SKF PHC C-13T row's 44.9/50.75 mm pin lengths and the core dimensions, while keeping supplier designation GHRC-13T separate. Its q is kg/m, not kg/step. The same catalogue's generic sprocket tables are for DIN 8165/8167/8168 conveyor chains; the escalator section contains chain data, not a C-13T mating sprocket drawing.

Source: https://www.bogaert-transmission.com/images/catalogi/bt/C-CONVEYOR%20CHAINS.pdf#page=79

### Hydraulic hose-route implementation — code state updated since the 2026-12-23 baseline

The 2026-12-23 note that the central CAD model had no hydraulic pipe-route schema is historical and is no longer the current implementation state:
- `LiftCadModel` now persists `hydraulicPipeRoutes` and `hydraulicPortReferences`.
- `engineeringProjectModel.tsx` validates source configuration keys and manufacturer evidence, working-pressure rating, design flow and manufacturer-published flow range; it persists route revisions and invalidates routes when the hydraulic configuration changes.
- `liftCadCore.tsx` checks hose-envelope interference with equipment and other routes.
- `synchronizeHydraulicHoseSweepFeatures` creates a circular section and a `sweep-solid` outer-envelope B-rep along a validated route. The fluid bore is not modelled in this collision solid.
- The Hydronic jack builder and hydraulic assembly are connected to the central model; unresolved ports are deliberately retained as unresolved.

**Current runtime status:** the schema, validation, collision checks and outer-envelope sweep implementation exist, but the default project has no approved hose route. The MINI 80×5 lower port still has no verified thread, seal, bore, centre coordinate or orientation. Consequently no source-backed route can be approved or used as a final hose assembly. This is now a missing-source-interface problem, not a missing route-schema implementation problem.



## 10. MGV25M current Rev11 evidence extraction for traction-drive gate G3 — 2027-01-01

The current official Montanari manual was reopened directly from the manufacturer URL and checked against the existing catalog record:

- Document: *MGV25 Range Installation, Use and Maintenance*, **REV11_04_2026**, dated 2026-04-16.
- Official URL: https://www.montanarigiulio.com/wp-content/uploads/2025/06/MANUALE_MGV25_RANGE_ENG_REV11.pdf
- Table 6, printed page 12 (PDF page 11): MGV25M motor ratings and brake data.
- Table 14 and Figure 4, printed page 17 (PDF page 16): sheave/rope options and machine outline.
- Installation section, printed page 24 (PDF page 23): direction-dependent static loads and M20 fixing torque.
- Thermal section, printed page 22 (PDF page 21): PTC winding protection and cooling-fan controls.

### Manufacturer values recorded for the reference variant

For the 210 V / 120 rpm / 5.5 kW row, code MGV25152803B700, Table 6 lists:
- Rated torque 385 N·m; maximum torque 665 N·m.
- Machine inertia field I = 0.2 kg·m².
- Duty rating 240 starts/hour, 40% ED (S5).
- Static load limits are direction-dependent: 3,400 kg downward, 1,800 kg upward and 1,000 kg lateral (installation section / Fig. 11).
- Machine mass 180 kg.
- Brake RTW350: 2 × 82 W, 207 VDC, 2 × 0.4 A, brake force 2 × 410 N·m; certificate EU-BD 845.
- M20, minimum bolt class 8.8, tightening torque 410 N·m; installation surface level tolerance 0.1 mm.
- Thermal protection: embedded PTC in the windings, winding temperature up to 130 °C, fan activation through thermo-contact; fan supply 230 VAC. Brake condition is monitored through one NO and one NC microswitch contact.

**Correction / source precedence:** the current Rev11 table says **240 starts/hour**, not 180 starts/hour. Use Rev11 for this reference record; do not carry forward the older 180S/H transcription. The existing catalog record already carries 240 starts/hour; this section adds the inertia and thermal evidence and pins all claims to the current revision.

### Important limits

The MGV25M machine code is repeated in Table 6 for more than one voltage/speed/power row. The 210 V / 120 rpm / 5.5 kW row is a reference variant only until the actual nameplate or order sheet confirms it. Table 14 gives discrete sheave diameter/face-width/rope-diameter/count/pitch combinations, but it does not provide the native groove cross-section, groove angle, undercut, contact pressure or rope traction acceptance table. Figure 4 is an outline drawing, not a complete native STEP/B-rep manufacturing model.

The new inertia value is the manufacturer table's machine inertia field; it does not include separately verified sheave, rope, coupling or other external rotating inertias. Brake torque from the manual is a component rating, not a completed stopping-distance, thermal-duty or emergency stopping calculation. No efficiency map is published in these cited tables. Therefore G3 is **partially evidenced but remains OPEN**.

### Engineering model disposition

The MGV25M reference catalog now records 0.2 kg·m² inertia, 240 starts/hour at 40% ED, PTC/fan thermal protection and brake status monitoring. These are source records only. The traction calculation formulas and default values were not changed; no new inertia or brake value has been injected into a final motor sizing or stopping calculation. The actual nameplate/order variant and the remaining system-level data must be confirmed before G3 can close.


## 11. Public supplier drawing located for one MGV25M pulley configuration — reference only

A freely accessible supplier drawing was located at Gravit's MGV25M product record:
- Supplier record: https://gravit.com.tr/en/product/Montanari-256
- Public one-page drawing PDF: https://gravit.com.tr/upload/mgv25m_2407x65.pdf
- The supplier page identifies its listed configuration as MGV25M, 240 mm pulley, 2:1 roping, 7 × 6.5 mm ropes, 1,000 kg capacity, 2.00 m/s car speed, 319 rpm, 11.9 kW and 180 kg machine mass.
- The PDF drawing provides orthographic machine-envelope and mounting dimensions, including 568 mm overall length, 344 mm vertical envelope and a 244 mm sheave diameter callout on the drawing.

This is a supplier configuration drawing, not a confirmed IlianaLift order/nameplate. It is not the previously recorded 210 V / 120 rpm / 5.5 kW reference row and must remain a separate configuration. The drawing shows the pulley externally but does **not** dimension the groove cross-section, groove angle, undercut, rope seating/contact pressure or full shaft/rope interface. It therefore improves the public evidence set for the 240 mm / 7-rope assembly envelope but does not close G2, certify traction, or authorize CAD manufacturing geometry. No 240 mm configuration was selected in the project by this research.


## 12. Hydronic public spare-parts catalogue recheck — jack-side port remains unavailable

The public Hydronic HL 04.06/04.07 spare-parts PDF was reopened as a final check against the MINI 80×5 port blocker:
- Source: https://hydroniclift.it/wp-content/uploads/2023/04/4-SPARE-PARTS-AND-COMPONENTS.pdf
- HL 04.06 Rev.D (2010-04), printed page 8: hose-selection table covers pump flows from 50 to 500 L/min and lists only 1, 1¼, 1½ and 2 inch hose families, with generic cylindrical BSP fittings. This does not size the MHY4 8–35 L/min power-unit range and does not identify the MINI 80×5 jack port.
- HL 04.07 Rev.E, rupture-valve drawing and setting sequence: provides valve selection/installation information for the listed H300/TRA 200/FULL RANGE configurations. It does not publish the missing Hydronic MINI 80×5 lower-port thread, seal, bore, axis, centre coordinate or connector projection.
- The catalogue also distinguishes the rupture-valve jack-side fitting from power-unit-side hose connection; none of those generic interfaces can be transferred to the unresolved MINI 80×5 port.

**Decision unchanged:** keep the MINI 80×5 lower pressure port position and connector unresolved. Do not select a hose end, draw a route, or infer the missing interface from the 50–500 L/min table, MHY4 power-unit fittings, KLEEMANN KZA or GMV drawings. The hydraulic route schema and validator are implemented; the remaining blocker is the exact manufacturer/project interface evidence, not a missing software feature.


## 13. C-13T chain reference drawing and mechanism boundary — 2027-01-01

The selected Donghua C-13T-14.29 reference dimensions are now exposed in the central escalator project derivation as `drawings.chainReference`. The generated sheet is a source-linked dimensional reference, not a reconstruction of Donghua's native CAD drawing and not a manufacturing drawing.

It labels the six-pitch step interface as 6 × 68.4 = 410.4 mm and shows only published dimensional values: roller outside diameter maximum 32 mm, pin diameter 14.29 mm, inner plate width b1 20.6 mm, plate height maximum 38.5 mm and plate thickness 4.8 mm. The sheet explicitly marks b1 as inner-plate width, not roller axial width, and carries a NOT FOR MANUFACTURE warning.

The existing mechanism remains a kinematic pitch-point model. Its chain-link references do not contain solid plate/bush geometry; the generated rail profile is still a project-configured parametric profile, not a sourced manufacturer rail section. Sprocket pitch circles and tooth pitch points are kinematic construction only. No actual tooth flank, root, tip, pocket, hub, web, keyway or shaft fit is claimed.

The previously user-supplied 19-link count is kept separate from the C-13T six-pitch step-spacing relationship. It has not been used as the escalator closed-loop link count because its component and assembly context has not been independently established.

**Remaining source blockers:** a matching C-13T sprocket drawing or validated CAD model with tooth count and full tooth profile; full chain link/plate/bush/roller width geometry and tolerances; actual twin-chain center spacing and roller/rail interface; manufacturer guide-rail cross-section and step-to-chain attachment details. Until these are supplied by a matching manufacturer source, the chain model remains KINEMATIC / REFERENCE ONLY.


## 14. C-13T expanded component dimensions and sprocket source audit — 2027-01-02

**Primary source:** Donghua Group, *Escalator Step Chains*, public manufacturer PDF: https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf (C-13T table and dimensional drawing, printed pages 5–6). The matching TraceParts product listing is C-13T-14.29: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS%3ATP01005001002002&Product=50-21092015-088647 .

Published C-13T values now explicitly retained in the profile:
- Pitch P = 68.40 mm; step distance Le = 410.4 mm = 6 × P.
- Roller outside diameter d1 max = 32.0 mm.
- Width between inner plates b1 = 20.6 mm (not roller axial width).
- Pin d2 max = 14.29 mm; pin length L max = 45.0 mm; overall pin length Lc max = 50.85 mm.
- Bush dimensions are preserved as the table labels only: d3 = 23.5 mm; d4 = 28.5 mm; bush length L1 max = 40.85 mm. No inner/outer fit interpretation is inferred from those labels.
- Plate height h2 max = 38.5 mm; plate thickness t/T = 4.8 mm.
- Qmin = 127.4 kN; Q0 = 140.0 kN; mass per step = 2.30 kg.

The central kinematic assembly now carries the selected manufacturer profile into the solved pose and adds a revolved parametric pin maximum-envelope for each pitch point in both chain rows, using only d2 max and L max. These are maximum-dimension envelopes, not finished pin geometry or verified fits. The independent chain-link pitch references remain non-solid. No bush, roller, plate or step attachment solid is created from the ambiguous/missing dimensions. The OCCT WASM integration suite now also builds a real cylinder B-rep at Ø14.29 × 45 mm and checks its volume against the analytical cylinder volume.

**Sprocket audit:** Donghua's official Chain Sprocket page describes general integral/combined/split chain sprockets and custom supply, but does not publish a C-13T escalator-step-chain sprocket tooth drawing, tooth count, root/tip dimensions, pocket width, flank profile, hub/bore/keyway, or tolerances. The linked general chain-sprocket PDF was not retrievable in the current public inspection path and is not identified as a C-13T escalator sprocket. TraceParts exposes a CAD listing for the C-13T chain, not a matching C-13T sprocket. Generic T68/T68.13 and conventional roller-chain sprockets are not accepted as interchangeable: their chain dimensions and attachment details differ. **G2 remains OPEN; no tooth geometry or tooth count is selected.**

**Remaining C-13T component blockers:** plate outer contour and hole-center/edge geometry; verified d3/d4 interpretation and pin/bush/roller fit; roller axial width and bearing construction; step attachment plate/axle geometry and transverse spacing; chain-row spacing and manufacturer installation tolerances. The TraceParts listing indicates CAD models are offered, but its product page currently requires JavaScript/robot verification and the native CAD file could not be retrieved. Until it is accessible, only the explicitly dimensioned pin envelope is modelled.
