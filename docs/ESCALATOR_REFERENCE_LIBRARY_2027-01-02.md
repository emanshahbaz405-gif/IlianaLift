# کتابخانه منابع نقشه و کاتالوگ پله‌برقی — 2027-01-02

این فهرست برای توسعه CAD و طراحی assembly است. هر منبع با دامنه استفاده مشخص شده تا ابعاد مدل‌های مختلف با یکدیگر مخلوط نشوند.

## 1. Donghua — Escalator Step Chains

- PDF ناشر: https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf
- صفحه محصول/کاتالوگ: https://www.dhchain.com/
- نوع سند: نقشه‌های زنجیر پله‌برقی، نماهای زنجیر و جدول ابعاد چند خانواده.
- ارزش برای پروژه: مرجع مستقیم C-13T و چند خانواده دیگر؛ نشان‌گذاری pitch، roller، pin، bush، plate و step distance.
- C-13T values: P=68.40 mm، d1 max=32.0 mm، b1=20.6 mm، d2 max=14.29 mm، L max=45.0 mm، Lc max=50.85 mm، d3=23.5 mm، d4=28.5 mm، L1 max=40.85 mm، h2 max=38.5 mm، t/T=4.8 mm، Le=410.4 mm.
- محدودیت: این PDF ابعاد tooth profile چرخ‌زنجیر، roller axial width، contour کامل plate، fit و جزئیات اتصال step axle را برای C-13T مشخص نمی‌کند. از جدول به‌تنهایی نباید solid ساختنی برای این موارد ساخته شود.

## 2. PTI — Escalator Step Chains

- PDF مستقیم: https://pti.eu/pdf/chains/Conveyor%20Chains/Escalatorstep.pdf
- نوع سند: نقشه‌های زنجیر پله‌برقی و جدول چند خانواده، شامل C-13T، P67-FD، C-16V، C-12V و زنجیرهای دیگر.
- ارزش: cross-check مستقل نام‌گذاری ابعاد و اندازه‌های C-13T؛ نمایش chain links، pins، bushes، rollers و فاصله گام تا step.
- نکته مهم: خود PDF در بخش‌های مختلف چند نوع زنجیر با فاصله سه‌گام یا شش‌گام را نشان می‌دهد. برای C-13T جدول اصلی مقدار Le=410.4 mm (شش گام) می‌دهد؛ این مقدار نباید با زنجیرهای دیگر یا نقشه‌های سه‌گام اشتباه شود.
- محدودیت: نقشه sprocket tooth و جزئیات ساخت attachment/step axle برای C-13T را تکمیل نمی‌کند.

## 3. WITRA / Wippermann — Main Catalogue, ISO 606 Sprockets

- PDF مستقیم: https://dunbelt.com/wp-content/uploads/pdf/witra/Catalogo-Geral-WITRA.pdf
- نسخه سند: Witra HK-02/2022.
- صفحات چاپی مرتبط: 42–46.
- نوع سند: نقشه‌های sectional sprocket، زنجیرهای ISO 606 و جداول ابعاد بر اساس تعداد دندانه.
- ارزش: مرجع آموزشی برای ساختار نقشه sprocket، پارامترهای pitch diameter، outside diameter، bore، axial width، tooth width و hub.
- محدودیت حیاتی: جدول‌های این سند برای زنجیرهای استاندارد ISO 606 نظیر 06B/08B/10B هستند، نه زنجیر پله‌برقی C-13T. هیچ‌یک از اعداد، tooth profileها یا boreها نباید به C-13T منتقل شوند. فقط روش dimensioning و ساختار نقشه به‌عنوان الگو قابل استفاده است.

## 4. Mitsubishi Electric — Escalator Series Z

- PDF مستقیم: https://www.mitsulift.com/wp-content/uploads/2018/07/Escalator.pdf
- صفحات مرتبط: بخش «Layout for EN115 Code — Escalator Series Z»، صفحه چاپی مربوط به EN 30° (در PDF حدود صفحه 13).
- نوع سند: plan/layout، side elevation، support beam section، floor opening/foundation و ابعاد نصب.
- ارزش: مرجع مناسب برای ساختار نقشه‌های plan/elevation/section، موقعیت تکیه‌گاه‌ها، فضاهای آزاد، انتهای truss و اتصال به سازه ساختمان.
- محدودیت: داده‌های ابعادی Series Z و کد/نسخه مشخص آن هستند. برای مدل عمومی IlianaLift فقط الگوی ترسیم و interface checklist استفاده شود؛ ابعاد باید با پیکربندی پروژه و مرجع سازنده خودش تعیین شوند.

## 5. KONE — TransitMaster 140 Planning Guide

- PDF مستقیم: https://www.kone.fi/Images/planning-guide-kone-transitmaster-140_tcm36-19064.pdf
- نوع سند: planning dimensions، side elevation، مقطع عرضی، support span، truss dimensions و reaction force formulas.
- ارزش: برای طراحی ساختار داده truss، تکیه‌گاه‌های انتهایی/میانی، مقطع عرضی و خروجی reaction table مفید است.
- محدودیت: مدل TransitMaster 140 و پیکربندی اعلام‌شده در سند (30°، step width 1000 mm، چهار پله افقی در هر landing و code مشخص) را توصیف می‌کند. فرمول‌ها/ابعاد آن به سایر مدل‌ها تعمیم خودکار ندارند.

## 6. Otis — US5819910A, Noise Reduced Step Chain Sprocket

- صفحه ثبت اختراع: https://patents.google.com/patent/US5819910A/en
- PDF: https://patentimages.storage.googleapis.com/2f/ca/3a/587c6e52ba7bf4/US5819910.pdf
- نوع سند: ثبت اختراع با شکل‌های مفهومی escalator، step chain، drive sprocket و نحوه تماس bush با دندانه.
- ارزش: شکل‌های 1 تا 5 برای شناخت رابطه step chain strands، connecting axles، sprocket body، tooth roots و engagement؛ همچنین یک نمونه overlay انعطاف‌پذیر برای کاهش صدای تماس را توضیح می‌دهد.
- محدودیت: سند نقشه ساخت dimensioned یا مشخصات یک sprocket قابل سفارش برای C-13T نیست. هیچ ابعاد دندانه، تعداد دندانه، bore، ماده یا load rating از آن به‌عنوان داده ساخت برداشت نشود.

## 7. اصول استفاده از این منابع در مدل CAD

1. هر قطعه باید manufacturer/model/part number/source/revision و واحدهای خود را داشته باشد.
2. نقشه عمومی یا ثبت اختراع فقط می‌تواند مرجع مفهومی باشد، مگر اینکه ابعاد و رابط‌های لازم برای ساخت را مشخص کرده باشد.
3. زنجیر و sprocket باید به‌صورت matched interface بررسی شوند: pitch، roller/bush diameter، width، tooth space، chain articulation، engagement phase و side clearance.
4. قطر گام sprocket به‌تنهایی tooth profile را تعیین نمی‌کند؛ profile باید از استاندارد/نقشه سازنده یا CAD معتبر اخذ شود.
5. برای assembly پله‌برقی باید علاوه بر زنجیر، attachment/axle، shafts، bearings، guide rails، tensioning system، truss و mounting interfaces منبع داشته باشند.
6. مدل CAD تا وقتی ابعاد کلیدی و B-rep/STEP معتبر ندارد، باید با وضعیت `reference-only` یا `layout-envelope-unverified` مشخص شود و در BOM ساخت/خرید قطعی شمرده نشود.

## وضعیت دریافت فایل‌ها

لینک‌های اصلی ناشر/ثبت اختراع ثبت شده‌اند تا فایل PDF مستقیماً دریافت شود. تلاش برای ذخیره باینری این PDFها از محیط اجرای ممیزی انجام شد اما DNS/اتصال خروجی به میزبان‌های فایل در این محیط برقرار نشد؛ بنابراین PDFها به‌عنوان فایل محلی یا دارایی commit‌شده معرفی نمی‌شوند.


## 6. Prior Telegram uploads — receipt and index verification (2027-01-02)

The shared-resource D1 index was queried directly. The following records already exist; no re-upload is requested:

| Telegram message | Indexed file | Indexed state | Engineering use |
|---|---|---|---|
| 36 and 38 | `bzxz.pdf` — extracted JB/T 8545—2010, 14 pages | Indexed; 15 chunks reported in the archive history | Escalator step-chain types, attachments, sprocket tooth-profile limits and reference formulas. The OCR of the dimensional tables is not reliable enough to release component dimensions. |
| 37 | `Catalog LANTURI TRANSPORTOARE.pdf`, 6 pages | Indexed | Conveyor/chain-family reference. The page extraction is largely image-based and does not provide a complete machine-readable C-13T component drawing. |
| 87 | `Dongbo-Chain-DBC-General-Catalogue (1).pdf`, 138 pages | Indexed; the temporary GitHub archive artifact also contained the original PDF | Manufacturer chain-family references. Printed pages 106–107 include escalator chain families and C-13T data. Its later sprocket pages concern standard conveyor chains and must not be substituted as an escalator step-chain sprocket drawing. |

The archive reader was asked to recover the original Telegram binaries for messages 36–38. It reported `not_found_in_bridge_updates`: those historical messages are indexed in D1, but their raw Telegram update records are absent from the bridge's update store. This is an archive retrieval limitation, not evidence that the user failed to upload the files. The indexed content remains usable; no re-upload is requested.

## 7. Additional manufacturer references checked

### 7.1 Donghua C-13T step chain

Primary reference: Donghua, *Escalator Step Chains*, public manufacturer PDF:
`https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf`

The existing C-13T model remains the primary reference for this family. Confirmed fields include pitch 68.4 mm, roller diameter max 32 mm, inner plate width 20.6 mm, pin diameter 14.29 mm, plate height max 38.5 mm, plate thickness 4.8 mm, bush dimensions retained under the manufacturer's D3/D4 labels, bush length max 40.85 mm, pin length max 45.0 mm, Lc max 50.85 mm, six-pitch step spacing 410.4 mm, Qmin 127.4 kN and Q0 140.0 kN.

Independent catalogue cross-check: SKF conveyor-chain catalogue, C-13T section. It reports small but material differences in some maxima (including pin lengths and Qmin). Donghua remains the primary source; SKF values are recorded as a cross-check, not silently averaged or substituted.

Still not dimensioned sufficiently for manufacturing: plate outline and hole coordinates, roller axial width, unambiguous D3/D4 fit interpretation, step attachment/axle geometry, and a matched C-13T sprocket tooth drawing and tooth count. The current pin solids therefore remain layout envelopes, not approved finished parts.

### 7.2 Canny KLF/KLB manufacturer installation reference

Reference: Canny Elevator, *Installation Manual of KLF/KLB Escalators* (32 pages), hosted at:
`https://arcolift.com/portal/images/CANNY/KLF_Escalator_Mechanical_Installation_Manual.pdf`

Useful documented evidence:
- Figure 2 and installation sections describe the upper/lower support-beam interface and builder's-work checks; the manual specifies H ±5 mm and an embedded-plate offset of 135 ±5 mm.
- Figure 13 identifies the drive, sprocket and drive-chain arrangement.
- Section 5.1.1 states that an extruding pin connects the step shaft at every three links; the step is fixed to the shaft through a nylon bush and positioned laterally by a clip.
- Section 12 describes intermediate support when rise exceeds 6 m, adjustable support bolts and vibration-isolating rubber pads.
- Figure 30 gives a complete escalator layout with truss, guide rail, step chain and drive station; Figure 31 is a dimensioned KLF30 balustrade assembly.

These are a separate KLF/KLB reference family. Its three-link attachment and nylon step-shaft bush must not be merged into the Donghua C-13T chain without a manufacturer cross-reference. The manual does not publish the step-chain pitch, attachment dimensions, step-guide-rail section dimensions or truss chord section sizes needed for a manufacturing model.

### 7.3 Schindler 9700 mechanical/maintenance reference

Reference: Schindler 9700 WMATA Operation & Maintenance Manual, Revision March 2012, public mirror:
`https://file.globalso.com/file_manage/1579/20240913/schindler-9700-operation-maintenance-manual-2012.pdf`

Useful architecture evidence:
- Truss: welded triangulated framework; chord L-profile size and truss height are load-dependent; end and intermediate supports are adjustable and use vibration-isolating pads.
- Track system: drive-station and tension-station track blocks, inclined middle tracks, chain-roller and step-roller tracks, tangential tracks and relieving curves.
- Main shaft: hollow shaft, step-chain sprockets fixed by high-tensile bolts and dowels, insert axle and bearings. The manual identifies tapered-roller bearings in the gearbox and self-aligning roller bearings in the main-shaft arrangement; a 114 ±0.5 mm bearing-position dimension is given for the referenced shaft repair procedure.

This manual is an arrangement and maintenance reference, not a complete production drawing. It does not disclose the shaft diameters/steps/fits, exact bearing part numbers, sprocket tooth geometry, or the numerical cross-section of the track profiles.

### 7.4 KONE public planning guide

Reference: KONE, *TransitMaster 140 Planning Guide* (public planning document). It is suitable for the overall escalator envelope, building interface and support-layout checks. It is not a source for the missing internal chain, sprocket, shaft or track manufacturing geometry.

A separate KONE training guide found online is explicitly marked “training purposes and internal use only” and says its technical information must not be used for design/manufacture. It is excluded from engineering design inputs.

## 8. Stage-3/4 engineering decision

Do not combine the C-13T, Canny KLF/KLB, Schindler 9700 and PT135HP dimensions into one synthetic chain or escalator. They are separate manufacturer families. Use each only for its documented reference role.

Current source-backed geometry status:
- C-13T: pitch-line/loop and pin envelopes are supported; complete plate, roller, bush, attachment and matched sprocket solids are not yet manufacturing-defined.
- Canny KLF/KLB: overall layout, support arrangement and step-shaft attachment concept are documented; component dimensions are insufficient for a production chain or guide-rail B-Rep.
- Schindler 9700: track-block architecture, shaft/bearing arrangement and truss construction are documented; exact manufacturing dimensions and bearing selection data are absent.
- Truss: only a parametric layout/reference envelope can be prepared until the actual rise, step width, loads, steel grade, chord sections, joint details and support reactions are selected.
- Guide rail: centerline/track-block arrangement can be modeled, but the running profile, cross-section, material, wear surface, transition radii and mounting tolerances require a dimensioned manufacturer drawing.
- Shaft/bearing: arrangement can be modeled, but the shaft drawing, bearing model, fits, loads, speed and life target are required before producing procurement geometry or a final BOM.

No unverified dimensions are promoted to manufacturing data.
