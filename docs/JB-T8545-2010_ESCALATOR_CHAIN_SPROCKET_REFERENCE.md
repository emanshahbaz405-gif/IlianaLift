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

## Implications for IlianaLift's escalator mechanism

1. Preserve the existing chain-pitch kinematics and pitch-circle calculation; the standard confirms the mathematical form.
2. Do not equate pitch-circle points with a real tooth profile. Use the standard envelope to constrain a real tooth contour.
3. Keep chain rollers and sprocket teeth as separate solids. The intended roller-to-tooth seating contact is allowed; unintended solid overlap elsewhere is not.
4. Couple tooth count, pitch, roller diameter, chain phase and both sprocket phase offsets from the same central chain definition.
5. Calculate paired-chain synchronization and pre-tension checks from the selected chain specification.
6. Do not promote the ST68A row to a manufacturer CAD part or merge its strength value into the C-13T record without a matching primary manufacturer drawing.

## Page map

- Printed page 1: scope, definitions, chain terminology and base geometry.
- Printed pages 2–3: chain construction variants.
- Printed pages 4–5: chain dimensions and tensile strength tables.
- Printed page 6: chain tolerances, tensile test and pre-tension requirements; sprocket pitch-circle equation.
- Printed pages 7–9: sprocket geometry, tooth-form limits, width and runout/bore requirements.
- Printed page 10: unit-pitch pitch-circle diameter table.

## Status

The original archive has been downloaded and retained; the RAR5 container has been safely extracted. The shared Document API has been deployed with the empty-index recovery fix. D1 verification for Telegram message 36 confirms 14 OCR pages and 15 searchable text chunks under document ID d9cb8a1d-111c-4986-9278-622d83be5241. A spot-check shows the OCR method ran on all pages, but table-heavy pages 5 and 8 have weak character recognition; do not use OCR text alone as the authority for numeric dimensions. Critical values above were checked against the source page images and manufacturer catalogue references. OCR quality improvement remains open.

## External source cross-checks

- Donghua's official escalator-step-chain drawing and catalogue list C-13T dimensions and the 127.4 kN minimum / 140 kN average tensile strengths: https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf
- TraceParts lists the manufacturer CAD item C-13T-14.29 and the same chain data. This is a chain CAD item, not a sprocket CAD drawing: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS%3ATP01005001002002&Product=50-21092015-088647
- No dimensioned C-13T sprocket drawing or C-13T sprocket CAD model was found in the manufacturer catalogue/CAD listing checked on 2026-12-25. The listed downloadable CAD relates to the chain assembly; it cannot be substituted for a sprocket tooth profile.
- Until a manufacturer sprocket drawing is obtained, the CAD model may retain a pitch-circle/reference construction and analytical roller-phase checks, but must label the tooth contour and flank contact as unverified. No nominal flank-contact or manufacturing-ready claim is permitted.
- China's National Standard Information Public Service Platform identifies JB/T 8545-2010 as the current recommended industry standard and records that it replaces JB/T 8545-1997: https://std.samr.gov.cn/hb/search/stdHBDetailed?id=8B1827F1A424BB19E05397BE0A0AB44A
