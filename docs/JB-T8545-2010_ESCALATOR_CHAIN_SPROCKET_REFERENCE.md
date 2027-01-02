# JB/T 8545—2010 — Escalator step chain and sprocket engineering reference

## Source and processing record

- Source channel: `SiteResourcesilianalif`, Telegram message `36`.
- Uploaded archive name: `JB-T8545-2010-150442.zip` (4,629,100 bytes).
- Container identification: RAR5 despite the `.zip` filename.
- Extracted document: `bzxz.pdf`, 14 scanned pages, 5,057,129 bytes.
- Archive SHA-256: `18e79c4b17753c4289322ccf8db33854b5ed8598e94748d098cc53b0b2b8596e`.
- PDF SHA-256: `e0308f24d4c762ef35224a620f742e5043e310fff7b4cfd76f2ca28aa35d4dd3`.
- Standard title: *Escalator step chains, attachments and sprockets*.
- Edition: JB/T 8545—2010; replaces JB/T 8545—1997.
- This is a scanned standard. Values below were transcribed from the page images; verify critical production dimensions against a manufacturer drawing before release.

## Directly useful standard requirements

### Chain geometry and tolerances

- The standard defines chain construction, nominal pitch, principal dimensions, tensile strength, chain-length accuracy, attachments and matching sprockets.
- Chain pitch accuracy: deviation not greater than 0.1% of nominal length.
- Step-pitch synchronization accuracy: not greater than 0.3 mm.
- Chain-length synchronization accuracy between paired chains: not greater than 0.3 mm.
- Recommended chain pre-tension: 30% of the minimum tensile strength specified for the selected chain.
- Minimum tensile strength is a chain qualification value, not an allowable working load. Do not use it as the design working tension.
- After a tensile test, the tested chain is not to be reused.
- The standard says the actual chain/sprocket tooth form must be mutually compatible; dimensions at the interchangeability limits are not manufacturing tolerances for every chain.

### Reference chain row: ST68A

Table 2 (printed page 5) includes this 68.40 mm pitch family:

| Parameter | ST68A |
|---|---:|
| Nominal chain pitch, p | 68.40 mm |
| Inner-link plate width, b1 | 20.7 mm |
| Outer-link plate width, b2 | 30.5 mm |
| Chain outer width, b3 | 30.7 mm |
| Pin length, b4 | 46.0 mm |
| Roller outside diameter, d1 | 32.0 mm |
| Pin diameter, d2 | 14.29 mm |
| Bush inside diameter, d3 | 14.34 mm |
| Inner plate height, h2 | 38.5 mm |
| Tensile test force | 10,400 N |
| Minimum tensile strength | 130.0 kN |
| Chain construction code | Y |
| Links per step pitch | 6 |
| Step pitch / chain length entry | 410.4 mm |

**Important matching caveat:** the existing IlianaLift C-13T manufacturer profile has nearby geometry (68.4 mm pitch, 32 mm roller, 14.29 mm pin, 38.5 mm plate height), but its currently recorded manufacturer minimum breaking load is 127.4 kN. That does not meet the ST68A table value of 130.0 kN. Therefore ST68A is a geometric reference candidate, not proof that C-13T is the same chain designation. Keep the manufacturer record and standard reference separate until the original manufacturer drawing resolves the difference.

### Sprocket pitch circle

For chain pitch p and effective tooth count z:

\[
d = \frac{p}{\sin(180^\circ/z)}, \qquad R = d/2
\]

The existing kinematic solver's pitch radius expression \(p/(2\sin(\pi/z))\) is algebraically equivalent.

### Standard tooth-form envelope

The standard's Figure 5 gives minimum and maximum tooth-form limits for Y-type chain arrangements. With roller diameter \(d_1\) and effective tooth count \(z\), the scanned equations read:

**Minimum tooth form**
\[
r_{e,\max}=0.12d_1(z+2),\quad
r_{i,\min}=0.505d_1,\quad
\alpha_{\max}=140^\circ-\frac{90^\circ}{z}
\]

**Maximum tooth form**
\[
r_{e,\min}=0.008d_1(z^2+180),\quad
r_{i,\max}=0.505d_1+0.069\sqrt[3]{d_1},\quad
\alpha_{\min}=120^\circ-\frac{90^\circ}{z}
\]

These are limiting profiles, not a single manufacturer-specific tooth contour. A production tooth should be selected within the allowed envelope and validated against the actual roller, chain phase, clearances and contact pattern.

**Equation/source-notation hold (verified against the scanned page image, not OCR alone):** the JB/T 8545—2010 page 8 image places the two r_e expressions under separate minimum- and maximum-tooth-groove headings. For z=12 and d1=32 mm, the printed expressions evaluate to 53.76 mm and 82.944 mm. Public roller-chain reproductions differ in how the two expressions are labelled as r_e max/min: some reproduce the JB/T labels and others reverse the labels. The pair therefore must not be silently normalized or treated as an ordinary scalar interval. Preserve the JB/T expressions verbatim under their respective profile-case headings; no production tooth contour is to be generated until a controlled interpretation or a dimensioned sprocket drawing matched to the actual chain resolves the notation.

### Sprocket width and quality notes

- Nominal tooth width: \(b_f=0.95b_1\); the standard notes that \(0.93b_1\) may be agreed with the manufacturer.
- Nominal tooth-side chamfer width: \(b_a=0.16b_1\).
- Nominal tooth-side radius: \(r_x=1.6b_1\).
- Bore tolerance: H8 unless otherwise agreed.
- Radial runout and face runout are limited to grade 10.
- Sprocket pitch accuracy is important; the standard directs the user to consult the manufacturer for the detailed value.
- Teeth produced in the same specification and production batch are required to be consistent.

## New cross-check: two Donghua catalogs vs. JB/T 8545—2010

The two catalog PDFs have now been checked at their escalator-chain sections, using the table headings and adjacent dimension drawings rather than treating the D1 OCR text as authoritative:

- Donghua reduced escalator-chain catalog, printed page 5: C-13T table.
- Donghua transport-chain catalog, printed page 5: the same C-13T table and values. Its printed page 4 lists other step-chain families (ST131/JJT131/ST133 etc.); those rows are not C-13T and must not be mixed into this comparison.
- D1 extraction for Telegram message 37 contained only page headings for the transport catalog and did not preserve the table cells. The source PDF table was therefore used for the dimensional transcription.
- Telegram message 38 is the JB/T standard PDF extracted from the archive, not a second Donghua catalog.

### Donghua C-13T catalog values

| Parameter | C-13T | Unit |
|---|---:|---|
| Pitch P | 68.40 | mm |
| Roller diameter d1 max | 32.0 | mm |
| Width between inner plates b1 | 20.6 | mm |
| Pin diameter d2 | 14.29 | mm |
| Pin length L | 45.0 | mm |
| Pin length Lc max | 50.85 | mm |
| Bush diameter d3 | 23.5 | mm |
| Bush diameter d4 | 28.5 | mm |
| Bush length L1 max | 40.85 | mm |
| Plate height h2 max | 38.5 | mm |
| Plate thickness t/T | 4.8 | mm |
| Distance between steps Le | 410.4 | mm |
| Minimum tensile strength Qmin | 127.4 | kN |
| Average tensile strength Q0 | 140.0 | kN |
| Weight per step q | 2.30 | kg |

The catalog row is internally consistent on step pitch: \(6\times68.40=410.40\,\mathrm{mm}\).

### Comparison against the standard's ST68A row

| Parameter | Donghua C-13T | JB/T ST68A | Difference / interpretation |
|---|---:|---:|---|
| Pitch | 68.40 mm | 68.40 mm | Match |
| Roller diameter | 32.0 mm | 32.0 mm | Match |
| Inner plate width | 20.6 mm | 20.7 mm | 0.1 mm difference |
| Pin diameter | 14.29 mm | 14.29 mm | Match |
| Pin length | L=45.0 mm; Lc max=50.85 mm | b4=46.0 mm | Similar, but drawing datums and symbol definitions must be checked |
| Inner plate height | 38.5 mm | 38.5 mm | Match |
| Step pitch | 410.4 mm | 410.4 mm | Match |
| Minimum tensile strength | 127.4 kN | 130.0 kN | C-13T is 2.6 kN (2.0%) lower |
| Average tensile strength | 140.0 kN | Not used here for equivalence | Do not infer standard equivalence from average value |
| Bush diameters | 23.5 / 28.5 mm (catalog d3/d4) | Standard d3 is a different feature (bush bore) | Symbol names are not interchangeable |

**Conclusion:** the C-13T is geometrically close to the standard's ST68A family and shares its pitch, roller diameter, pin diameter, plate height and step pitch. It is not identical on every recorded dimension, and its published minimum tensile strength is lower than the ST68A value. Do not relabel the C-13T as ST68A, do not overwrite its manufacturer data with standard values, and do not infer working load from either minimum breaking-strength figure. For engineering calculations use the exact C-13T manufacturer record where the installed chain is confirmed to be C-13T; retain the ST68A values only as a separate standard reference.

## Preliminary pitch-circle calculation (not a tooth-profile release)

For the confirmed C-13T pitch \(p=68.40\,\mathrm{mm}\), the pitch diameter remains a function of the selected sprocket tooth count:

\[
d(z)=\frac{68.40}{\sin(180^\circ/z)}\;\mathrm{mm}
\]

Illustrative only, for \(z=12\):
- Pitch diameter: approximately 264.28 mm.
- Pitch radius: approximately 132.14 mm.
- With \(d_1=32\,\mathrm{mm}\), the printed tooth-form expressions evaluate to \(r_{e,\max}=53.76\,\mathrm{mm}\) and \(r_{e,\min}=82.944\,\mathrm{mm}\), while \(r_{i,\min}=16.16\,\mathrm{mm}\), \(r_{i,\max}\approx16.38\,\mathrm{mm}\), \(\alpha_{\max}=132.5^\circ\), and \(\alpha_{\min}=112.5^\circ\).
- The contradictory r_e bounds prevent treating this as a valid closed tooth-form envelope. The z=12 result is not a selected or approved tooth count.

## Implications for IlianaLift's escalator mechanism

1. Preserve the existing chain-pitch kinematics and pitch-circle calculation; the standard confirms the mathematical form.
2. Do not equate pitch-circle points with a real tooth profile. Use the standard envelope to constrain a real tooth contour.
3. Keep chain rollers and sprocket teeth as separate solids. The intended roller-to-tooth seating contact is allowed; unintended solid overlap elsewhere is not.
4. Couple tooth count, pitch, roller diameter, chain phase and both sprocket phase offsets from the same central chain definition.
5. Calculate paired-chain synchronization and pre-tension checks from the selected chain specification.
6. Do not promote the ST68A row to a manufacturer CAD part or merge its strength value into the C-13T record without a matching primary manufacturer drawing.
7. Do not claim real roller/flank contact or manufacturing-ready geometry until the actual C-13T sprocket drawing or written tooth-profile clarification is obtained.

## Page map

- Printed page 1: scope, definitions, chain terminology and base geometry.
- Printed pages 2–3: chain construction variants.
- Printed pages 4–5: chain dimensions and tensile strength tables.
- Printed page 6: chain tolerances, tensile test and pre-tension requirements; sprocket pitch-circle equation.
- Printed pages 7–9: sprocket geometry, tooth-form limits, width and runout/bore requirements.
- Printed page 10: unit-pitch pitch-circle diameter table.

## Status

The original archive has been downloaded and retained; the RAR5 container has been safely extracted. The shared Document API has been deployed with the empty-index recovery fix. D1 verification for Telegram message 36 confirms 14 OCR pages and 15 searchable text chunks under document ID d9cb8a1d-111c-4986-9278-622d83be5241. Message 38 was separately processed and indexed as the same standard PDF under document ID d3810b14-f902-4879-bb7a-172902fe1689, with 14 pages and 15 chunks. The transport catalog in message 37 was indexed as 6 pages and 6 chunks, but its scanned table cells were not preserved by OCR; the source PDF table was used for the transcription above. Critical catalog values were cross-checked against the rendered PDF table and the standard values retained from the original scanned page review. No production tooth contour has been released.

## External source cross-checks

- Donghua reduced escalator-step-chain catalog, C-13T table: https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf
- Donghua transport-chain catalog, C-13T table: https://www.leco.ro/cs-content/cs-docs/cataloage/4.DONGHUA/Catalog%20LANTURI%20TRANSPORTOARE.pdf
- TraceParts lists the manufacturer CAD item C-13T-14.29 and the same chain data. This is a chain CAD item, not a sprocket CAD drawing: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS%3ATP01005001002002&Product=50-21092015-088647
- No dimensioned C-13T sprocket drawing or C-13T sprocket CAD model was found in the manufacturer catalogue/CAD listing checked on 2026-12-25. The listed downloadable CAD relates to the chain assembly; it cannot be substituted for a sprocket tooth profile.
- Until a manufacturer sprocket drawing is obtained, the CAD model may retain a pitch-circle/reference construction and analytical roller-phase checks, but must label the tooth contour and flank contact as unverified. No nominal flank-contact or manufacturing-ready claim is permitted.
- China's National Standard Information Public Service Platform identifies JB/T 8545-2010 as the current recommended industry standard and records that it replaces JB/T 8545-1997: https://std.samr.gov.cn/hb/search/stdHBDetailed?id=8B1827F1A424BB19E05397BE0A0AB44A


## Project-held escalator chain and sprocket source index — do not request re-upload

The following catalogues/drawings are already registered in the project archive, engineering notes or manufacturer-source register. Reuse these sources directly; do not ask the user to resend the Dongbo, Yaran, Selecom/Hydra or Home Lift catalogues already indexed.

| Source | Project/archive status | Relevant content | Engineering boundary |
|---|---|---|---|
| Donghua reduced escalator step-chain catalogue | Public manufacturer PDF checked; C-13T row transcribed | C-13T-14.29 dimensions, 68.4 mm pitch, 32 mm roller, six pitches/step | Does not provide a complete matched sprocket tooth drawing |
| Donghua C-13T TraceParts item | Manufacturer CAD listing recorded | C-13T-14.29 CAD selector | Native STEP download was locked/not imported; chain CAD listing is not sprocket CAD |
| Dongbo DBC General Catalogue | User-supplied PDF already indexed in SharedProjectResources (message 87); distributor copy checked | Printed p.107 C-13T row; sprocket section pp.114–134 reviewed | Generic roller/conveyor sprockets are not identified as C-13T matched |
| SKF PHC C-13T catalogue | Public catalogue checked; source registered | Independent C-13T row, L/Lc and Qmin cross-check | Separate supplier record; q basis kg/m; no mating sprocket drawing |
| Bogaert GHRC-13T C-series catalogue | Public catalogue checked; source registered | Printed p.C78 dimensional row | Generic DIN sprocket pages are not a C-13T tooth profile |
| PTI escalator step-chain catalogue | Public PDF checked; source registered | Independent C-13T row cross-check | Chain dimensions only; no matched sprocket tooth geometry |
| JB/T 8545—2010 | 14-page scanned standard previously extracted/reviewed and transcribed in this document | ST68A reference, pitch-circle relation and tooth-form clauses | Conflicting public reproductions of r_e min/max labels remain unresolved; no production profile derived |
| Otis OSC Parts Catalog Ch.5 | OEM parts catalogue checked; source registered | Printed pp.140–141: Otis step-chain sprocket part numbers, tooth counts and ODs | Otis-specific families; not confirmed as 68.4 mm / 32 mm C-13T |
| Otis SPL 51-GAA26170D and 51-9703EE | OEM exploded drawings checked | Main-drive assembly arrangement and sprocket callouts | Exploded views, not dimensioned manufacturing drawings |
| YaranBook1.pdf | SharedProjectResources manifest: 111 pages | Existing project reference catalogue; page OCR/review logged in archive | Use its indexed page notes before requesting any new copy |
| selecom book 3201and hydra plusp1.pdf | SharedProjectResources manifest: 50 pages | Existing Selecom/Hydra reference | Use existing indexed page notes |
| 10-HOME-LIFT-COMPONENTS.pdf | SharedProjectResources manifest: 29 pages | Existing Hydronic home-lift components source | Already reviewed for MINI 80×5 |
| Dongbo-Chain-DBC-General-Catalogue.pdf | SharedProjectResources manifest: 138 pages | Existing DBC chain/sprocket catalogue | Already reviewed at escalator-chain and sprocket sections |

### Source URLs for direct reuse

- Donghua: https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf
- TraceParts C-13T-14.29: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS%3ATP01005001002002&Product=50-21092015-088647
- Dongbo full catalogue: https://meggroup.com.au/wp-content/uploads/sites/2/2023/07/Dongbo-Chain-DBC-General-Catalogue.pdf
- SKF PHC C-13T: https://www.balisacr.com/wp-content/uploads/2019/07/Cata%CC%81logo-Cadenas.pdf
- Bogaert C-series: https://www.bogaert-transmission.com/images/catalogi/bt/C-CONVEYOR%20CHAINS.pdf
- PTI escalator chains: https://pti.eu/pdf/chains/Conveyor%20Chains/Escalatorstep.pdf
- Otis OSC Parts Catalog Ch.5: https://otiswave.otis.com/Documents/CAT/OSC%20Parts%20Catalog%20Ch.%205%20Escalator%20Parts.pdf
- JB/T 8545—2010 public text: https://www.bzxz.net/bzxz/150442.html

**No-reupload rule:** absence of a native STEP or a matched sprocket drawing must be recorded as a missing engineering deliverable, not as a missing source catalogue. Do not ask for any of the four archived PDFs above again.

## Central model audit — sprocket count, geometry and contact status (2026-12-25)

### What the current model actually contains

Audited current `main` sources:

- `engineering-app/src/engineering/engineeringProjectModel.tsx`
- `engineering-app/src/engineering/mechanismKinematics.ts`
- `engineering-app/tests/mechanismKinematics.test.ts`

The central `EngineeringProjectModel` has an optional `mechanismDefinition`; `createEngineeringProject("escalator")` does not seed an escalator mechanism definition or a sprocket tooth count. The mechanism definition can store `sprocketToothCount`, drive/idler center coordinates, chain pitch, chain spacing, roller diameter, phase offsets and an optional pocket width, but the source code does not establish a project-specific installed value for these fields.

The only literal 12-tooth / 100 mm-pitch chain definition found in the audited source is a test fixture. It is not a manufacturer dimension and must not be interpreted as the installed C-13T sprocket. The 12-tooth / 68.4 mm example in this document is a mathematical illustration only.

### Live saved-project check

The production `ilianalift-app` D1 database contains the engineering project tables, but the read-only query of `engineering_projects` joined to its current `engineering_project_snapshots` returned zero rows on 2026-12-25. Consequently there is no persisted production engineering-project snapshot from which to recover the actual sprocket count, center coordinates, shaft geometry or existing sprocket solid. This is a data-availability finding, not evidence that the physical escalator has no sprocket.

### What the kinematic solver computes — and what it does not

- `buildEscalatorSprocketTrackGeometry` computes the pitch-circle radius \(R=p/(2\sin(\pi/z))\), chain centerline arcs and discrete tooth pitch points.
- The tooth points are pitch references. They are not tooth solids, involute/flank curves, root arcs or a manufacturer sprocket contour.
- `solveEscalatorChainPose` checks roller-center phase and radial deviation relative to the pitch points. Without a sourced pocket width it reports `unverified`; if an arbitrary pocket width is supplied it can report only `pocket-clearance-only` or `phase-interference`.
- Applying the Donghua C-13T chain profile sets the manufacturer-sourced pitch and roller diameter, but intentionally clears the optional roller width and tooth-pocket width. The chain catalog does not specify a matching sprocket tooth profile.
- The audited derivation path generates chain track/guide-rail geometry, not a dimensioned C-13T sprocket B-rep. No real roller-tooth flank contact calculation is present in this path.

### Engineering decision

No tooth count, center distance, sprocket outside/root diameter, tooth thickness, tooth pocket width, hub/bore or flank contour can currently be promoted as the actual installed geometry. Do not select 12 teeth by inheriting the test fixture. Do not synthesize a closed profile from the contradictory \(r_e\) limits in JB/T 8545—2010.

For a clearly labeled *experimental-only* study, the next input set must come from the actual machine or its drawing: tooth count for each sprocket, shaft-center coordinates or center distance, bore/shaft dimensions, axial tooth width, sprocket phase reference, and measured or manufacturer-specified roller-pocket/flank dimensions. Once those are available, calculate the C-13T roller-center path, tooth-phase error, minimum running clearance and contact/interference envelope. A positive clearance check is not proof of load-bearing flank contact; contact location and normal direction must be solved from the actual tooth surface.

Until those inputs or a dimensioned manufacturer drawing are available, retain the pitch-circle reference model and keep contact state explicitly unverified. No production CAD or APK change is justified by the current evidence.


## 9. Dongbo General Catalogue — full escalator/sprocket section cross-check (2026-12-31)

The user-supplied Dongbo catalogue is already indexed in the shared resource archive as `Dongbo-Chain-DBC-General-Catalogue (1).pdf`, Telegram message 87. The distributor-hosted full PDF was also checked at its relevant page ranges:
- Escalator chain section: printed page 107. The C-13T row explicitly gives pitch 68.4 mm, roller diameter 32 mm, inner width 21 mm and breaking load 13,000 kgf. The preceding Type-C illustration is a generic chain construction view, not a C-13T sprocket drawing.
- Sprocket section contents: printed page 116 begins standard roller-chain sprockets; page 128 begins double-pitch-chain sprockets; page 132 begins standard-conveyor-chain sprockets. The inspected sprocket section pages 114–134 do not identify a C-13T escalator-step-chain sprocket family or a C-13T-matched tooth profile.
- The generic standard roller-chain and conveyor-chain sprocket tables must not be applied to the escalator C-13T chain merely because the same supplier publishes them.

### DBC C-13T vs Donghua C-13T-14.29

| Parameter | Dongbo DBC C-13T | Donghua C-13T-14.29 | Disposition |
|---|---:|---:|---|
| Pitch | 68.4 mm | 68.4 mm | Match |
| Roller diameter | 32 mm | 32 mm | Match |
| Inner width | 21.0 mm | 20.6 mm | 0.4 mm difference; keep separate |
| Breaking strength | 13,000 kgf | Qmin 127.4 kN; Q0 140 kN | 13,000 kgf ≈127.49 kN, numerically close to Qmin, but test basis is not stated as equivalent |
| Pin/bush/plate detail | Not given in this row | More detailed table values published | Do not fill DBC gaps from Donghua |

The DBC record is now retained as a separate `reference-data-only` entry in `manufacturerReferenceCatalog.ts`. It is not a substitute or interchangeability declaration for the selected Donghua chain. The calculated kgf-to-kN conversion is a unit normalization only; it does not make the test methods equivalent, and neither breaking-strength value is an allowable working load.

### 19-link component separation

The 19-link reference remains a separate handrail rotary/newel-chain investigation. It is not the C-13T main step chain, whose manufacturer row specifies six chain pitches per step (410.4 mm). No 19-link count is assigned to the C-13T loop.

### Code and test audit

- `mechanismKinematics.ts` derives a pitch-circle radius and discrete pitch points from a configured tooth count. It does not construct tooth-flank or root geometry.
- `applyEscalatorChainManufacturerProfile` intentionally clears unsourced roller width and tooth-pocket width when the Donghua profile is applied.
- `mechanismAssemblyIntegration.ts` creates zero-volume chain-link pitch references, not plate/bush solids or a sprocket B-rep.
- `engineeringProjectModel.tsx` now calls the escalator chain assembly builder and records sprocket-contact blocking reasons. The chain references move with the central mechanism but do not constitute a physical chain-link assembly.
- Existing kinematics tests use generic fixtures (including 100 mm pitch, 12 teeth and a 58 mm test pocket); those are algorithm fixtures, not the project's selected machine dimensions or approved sprocket data.
- The escalator envelope calculator remains a conceptual layout estimator and is separate from the C-13T chain/sprocket mechanism model.

### Current disposition

- Dongbo C-13T and Donghua C-13T-14.29: separate catalogue references with explicit differences.
- Main C-13T chain loop count: derive only from an approved/measured closed-loop path; do not use 19 links.
- Sprocket tooth count, tooth-root/flank profile, tooth width, hub/bore/keyway and exact shaft geometry: `UNRESOLVED`.
- Contact state: no production flank contact or manufacturing B-rep approved.
- No APK, Production deployment or manufacturing release was performed.

Sources:
- Dongbo General Catalogue (full PDF, distributor-hosted copy): https://meggroup.com.au/wp-content/uploads/sites/2/2023/07/Dongbo-Chain-DBC-General-Catalogue.pdf
- JB/T 8545—2010 public text preview: https://www.bzxz.net/bzxz/150442.html
- Example of a public roller-chain reproduction using the same r_e labels as the JB/T text: https://patents.justia.com/patent/7534182
- Example of an engineering reference reproducing the reversed r_e max/min assignment: https://www.yeyulingfeng.com/wendang/91874657.html


## 10. C-13T partial component model and chain-loop drawing update — 2027-01-02

The central kinematic pose now carries the selected manufacturer profile ID. When C-13T is selected, `buildEscalatorChainAssembly` adds a revolved parametric pin maximum-envelope for each pitch point in both chain rows, using the published d2 max = 14.29 mm and L max = 45.0 mm. The separate Lc max = 50.85 mm is retained as overall length evidence only; no locking/collar geometry is inferred.

The C-13T profile stores bush d3=23.5 mm, d4=28.5 mm and L1 max=40.85 mm under the source table's original labels. The code intentionally does not interpret d3/d4 as inner/outer fit diameters. No bushing or roller solid is generated from those fields. Roller axial width, plate outer contour/hole positions and step attachment geometry remain unavailable in the matched source.

A new `drawings.chainLoop` output renders the kinematic closed pitch-line and return path. It can be exported as SVG and included in the multi-view drawing sheet. Where pitch circles are shown, they are explicitly labeled as configured pitch circles only; the display offset between twin chain lines is illustrative, and the numeric centerline spacing is shown separately. No tooth profile, flank contact or rail section is claimed.

The OCCT WebAssembly suite now includes a primitive cylinder B-rep case at Ø14.29 × 45 mm and checks the volume against the analytical cylinder value. This validates the OCCT primitive operation for the documented maximum envelope; it does not certify the full chain assembly or its fit.

**Current component state:** pitch-point references + pin maximum envelopes + chain-loop SVG; plate/bush/roller solids, step attachments, matched sprocket teeth, shaft/bearings and structural truss details remain open. No manufacturing release is implied.
