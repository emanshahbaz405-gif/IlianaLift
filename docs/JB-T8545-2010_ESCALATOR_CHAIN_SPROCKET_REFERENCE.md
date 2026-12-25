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

**Equation interpretation hold (verified against page image, not OCR alone):** the printed page 8 image clearly shows the two r_e expressions under separate minimum- and maximum-tooth-form headings. For z=12 and d1=32 mm, they evaluate to 53.76 mm and 82.94 mm respectively, so the labels are mathematically inconsistent if interpreted as direct scalar lower/upper bounds. This is present in the source page image and is not merely an OCR transcription error. Related roller-chain references reproduce the same pair with the max/min assignment reversed. Preserve both equations as separate profile-case equations; do not normalize them into one interval or implement a production contour until the standard publisher/manufacturer clarifies the intended arc definitions in writing or supplies a dimensioned sprocket drawing.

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
