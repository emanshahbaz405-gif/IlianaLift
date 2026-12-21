# Manufacturer component library — source traceability stage

Date: 2026-12-21
Branch: `main`

## Current catalog architecture

- The editable CAD component library still contains parametric envelopes for common elevator and escalator component categories.
- Catalog-created envelopes are not manufacturer CAD models. Their UI labels them as preliminary envelopes until a real drawing/datasheet and exact geometry are supplied.
- Each CAD part can retain manufacturer, part number, source reference, certification reference, material, density, cost and manufacturer evidence status.
- Manufacturer evidence cannot be marked verified without source URL, document title, revision, valid document date, reviewer and review timestamp.
- Imported STEP/XCAF geometry can be checked against explicit manufacturer envelope dimensions and tolerances using `validateManufacturerEnvelopeMm`; the validator never invents tolerances.

## Source-backed reference records added

A read-only manufacturer reference catalog is now available inside the component library panel.

| Manufacturer | Reference designation | Available data | Geometry state |
|---|---|---|---|
| Çelikray | T70/A guide rail | Published section dimensions and section properties | Reference data only; detailed rail profile drawing/STEP not imported |
| Hangzhou Donghua | C-13T-14.29 step chain | Published pitch, roller/pin/bush/plate dimensions, step interval and tensile values | Reference data only; exact selected STEP configuration not imported |
| Blain Hydraulics | EV 3/4 inch | Flow, pressure, burst pressure, pressure drop and mass | Reference data only; no verified external envelope/CAD |
| Blain Hydraulics | KV1P/KV1S/KV2P/KV2S | Connection, flow, pressure and model-dependent speed data | Reference data only; model suffix/revision must be matched |
| Blain Hydraulics | R10 family | Connection, flow and pressure family ranges | Reference data only; exact size/model selection required |
| Blain Hydraulics | PU60 | Published tank-unit envelope, tank volume, flow and power | Published envelope only; internal geometry not represented |
| Blain Hydraulics | PU150 | Published tank-unit envelope, tank volume, flow and power | Published envelope only; internal geometry not represented |

Every record includes a source URL and source document title. Revision is intentionally null and the source status explicitly remains `catalogue-reference-needs-current-revision-review`; none is falsely marked manufacturer-verified.

## Hydraulic catalog preservation

The reference catalog explicitly retains the Blain EV/KV control valves, R10 pipe-rupture valve family and PU60/PU150 power units. This is reference data only; the records are not yet added as detailed solids to the CAD assembly. Do not remove the hydraulic catalog categories or replace them with generic traction-only entries.

## Updated official source records

- Çelikray T70/A is now tied to the official 2026/04 PDF catalog filename `Celikray-AsansorKilavuz-Raylari.pdf`, catalogue designation Rev01. The reference record includes the published cross-section and longitudinal dimensions, section properties, hole diameter/spacing, and the clearly mapped tolerance values. Ambiguous tolerance cells remain excluded pending manual drawing review. The separate T70 fishplate record includes its published plate dimensions and M12×35 / M2 mounting references.
  - Official technical catalog: https://www.celikogludc.com/wp-content/uploads/2026/04/Celikray-AsansorKilavuz-Raylari.pdf
  - Official rail product page: https://www.celikray.com/en/elevator-guide-rails-series-productpage/
  - Official fishplate page: https://www.celikray.com/en/fishplate-productpage/
- Donghua C-13T-14.29 now points first to the manufacturer's reduced escalator step-chain specification PDF; the TraceParts selector is retained as a secondary source and potential native-CAD selection route.
  - Manufacturer PDF: https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf
  - TraceParts product selector: https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS:TP01005001002002&Product=50-21092015-088647
- Blain records now link to the current official product pages where available. PU250 was added alongside PU60/PU150 using the published envelope 860×500×1170 mm, 250 L, 300 L/min and 22 kW. EV/KV/R10 remain hydraulic references and are not removed from the catalog.
  - Blain power units: https://blain.de/products/hydraulic-elevator-power-units/
  - Blain KV series: https://blain.de/de/produkte/steuerventile-hydraulische-aufzuege/kv-steuerventile/
  - Blain R10: https://blain.de/de/produkte/sicherheitsventile-hydraulische-aufzuege/r10-rohrbruchventil/

These records are now displayed in the CAD component library panel with source links, published values and mapped T70/A tolerances. The UI explicitly distinguishes reference-only geometry from published-envelope-only records. No record is inserted into the assembly as a detailed CAD solid by this reference browser.

## Regression coverage

- Unique manufacturer-reference IDs and non-empty source/document metadata.
- Explicit distinction between reference-only geometry and published-envelope-only records.
- Presence of the Blain hydraulic valve and power-unit families.
- No record is marked current-revision-verified or native CAD imported without evidence.

## Remaining work before a part can be called manufacturer-accurate

1. Obtain the current revision of the official PDF/drawing and record its actual revision/date.
2. Obtain the exact native STEP/IGES/DWG or dimensioned drawing for the selected model/configuration. A catalog page or product-family table alone is insufficient.
3. Record all critical dimensions, fits/tolerances, materials, mass, mounting interfaces, connector/port positions and configuration options.
4. Import the native geometry; preserve original units, product hierarchy, part names and placements.
5. Compare the imported B-rep's critical dimensions and interfaces with the source drawing using explicit source tolerances. An axis-aligned bounding-box match alone is insufficient for a complex part.
6. Only after independent review may the evidence status be set to verified. A parametric model built from complete published dimensions must be labeled as such and must not be presented as the vendor's original CAD.

## Explicit non-claims

- No Blain, Çelikray or Donghua native CAD file is claimed to have been downloaded in this stage.
- T70/A dimensions 70 × 65 × 9 mm do not define its full cross-section geometry; do not generate a detailed rail profile from those three values alone.
- PU60/PU150 external envelope dimensions do not define the tank, pump, motor, valve block or internal plumbing.
- Step-chain published data does not by itself define a complete assembled chain loop, link count, joint clearances, wear allowance or sprocket engagement.
- The current catalog reference records are not safety certification, supplier approval or proof of standards compliance.

## Release policy

APK remains deferred until all design, assembly, calculations, source-backed parts and engineering outputs are complete. No APK was built for this catalog-reference stage.
