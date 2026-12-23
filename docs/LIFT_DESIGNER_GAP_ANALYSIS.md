# تحلیل فاصله IlianaLift با DigiPara Lift Designer و معماری CAD/OCCT

تاریخ ممیزی: 2026-12-13  
شاخه مبنا: `main`  
Commit مبنا: `41d42af3d0a250ec316e9aa28b64a77258ec4381`

این سند ممیزی سورس و معماری است؛ گواهی اعتبار مهندسی، ایمنی، صحت محاسبات یا آمادگی ساخت/نصب نیست.

## ۱. معیار مقایسه

صفحه رسمی DigiPara برای Lift Designer قابلیت‌هایی مانند ShaftWizard، ساخت خودکار مدل سه‌بعدی و نقشه‌های دوبعدی، تغییر زنده ابعاد، گروه آسانسور، کتابخانه بیش از ۷۰ تأمین‌کننده، اتصال Excel، خروجی IFC با LOD/LOI، IFC 4.3، خروجی DWG/PDF/RFA/XLSX، کابین‌کانفیگوراتور و طراحی پله‌برقی/متحرک‌رو را معرفی می‌کند.

منابع رسمی:
- https://www.digipara.com/liftdesigner-features/
- https://www.digipara.com/product/digipara-liftdesigner-standard/
- https://www.digipara.com/liftdesigner/cabinconfigurator/
- https://www.digipara.com/liftdesigner/ (نسخه و قابلیت‌های 2025)

## ۲. معماری فعلی IlianaLift

- Frontend فعال: React + TypeScript در `engineering-app/`.
- Backend فعال در سورس: Cloudflare Worker + D1.
- مدل مرکزی پروژه: `engineeringProjectModel.tsx`؛ شامل قطعات، پارامترها، Sketch، قیدها، مونتاژ و تاریخچه Feature.
- گراف عملیات: `cadFeatureGraph.ts`؛ ترتیب توپولوژیک، تشخیص وابستگی مفقود/چرخه و rollback در شکست.
- اجرای Feature: `occtFeatureExecutor.ts`؛ Worker-based و دارای نگاشت تعدادی از عملیات به OCCT.
- هسته هندسی: `engineering-app/public/workers/occt-cad-worker.js` با `occt-wasm@5.27.0`.
- هویت توپولوژیک: `persistentTopology.ts`؛ استفاده از OCCT modified/generated/deleted history و adjacency؛ در موارد مبهم، وضعیت unresolved حفظ می‌شود.
- Sketch/Assembly solver: `cadKernel.ts`؛ حل عددی با مشتق‌گیری تفاضل محدود و دستگاه نرمال/میرایی.
- ذخیره پروژه: Cloudflare D1 برای metadata/snapshots؛ فایل‌های هندسی حجیم نیازمند راهبرد object storage/R2 هستند.

### نکته مهم درباره OCCT

فایل Worker از مسیر محلی `/workers/occt-cad-worker.js` سرو می‌شود؛ اما ماژول JavaScript و فایل WASM در حال حاضر از jsDelivr بارگیری می‌شوند. بنابراین Worker محلی است، ولی کل زنجیره اجرای هندسه هنوز self-hosted نیست.

Worker قابلیت‌هایی از جمله ساخت Solid از Sketch، Extrude/Revolve، Loft، Sweep، Boolean، Hole، Fillet/Chamfer، Shell، Pattern، Transform، BREP/STEP/STL، XCAF STEP، GLB و بررسی تداخل دقیق B-rep را در سورس دارد.

## ۳. ارزیابی قابلیت‌ها

| حوزه | وضعیت فعلی در سورس | فاصله اصلی با Lift Designer |
|---|---|---|
| مدل پارامتریک مشترک | پایه مرکزی پروژه و پارامترها وجود دارد | تضمین rebuild کامل و بدون snapshot قدیمی برای همه Featureها هنوز برقرار نیست |
| Feature Graph | DAG، ترتیب اجرا و rollback وجود دارد | بعضی عملیات ناشناخته در Executor به snapshot قبلی برمی‌گردند؛ این رفتار برای rebuild قطعی کافی نیست |
| Sketch | خطوط، دایره، Arc و Spline و قیود متعدد وجود دارد | Solver فعلی finite-difference و normal-equation است؛ مشتق تحلیلی و حل‌گر QR/SVD هنوز وارد main نشده |
| PR شماره ۲۰ | در PR نسخه‌ای با Householder QR، Jacobi SVD، تشخیص rank/condition و tangency دقیق‌تر وجود دارد | PR به‌علت divergence نباید یک‌جا merge شود؛ قابلیت‌ها باید انتخابی و با تست port شوند |
| Persistent topology | OCCT history و adjacency برای lineage استفاده می‌شود | عملیات پیچیده و تاریخچه‌های مبهم هنوز به آزمون مرجع بیشتری نیاز دارند |
| مونتاژ | مدل Joint و حل عددی مکانیزم وجود دارد | loop closure، درجات آزادی و motion analysis هنوز معادل حل‌گر صنعتی نیست |
| تداخل | بررسی static B-rep با OCCT و minimum distance؛ BVH برای مسیرهای مشی | تشخیص تداخل پیوسته در کل حرکت و تماس‌های پیچیده هنوز کامل نیست |
| قطعات سازندگان | کاتالوگ/تعریف پارامتریک عمومی و واردکردن STEP/XCAF وجود دارد | کتابخانه تأییدشده سازندگان با revision، provenance و ابعاد مرجع کافی وجود ندارد |
| نقشه دوبعدی | خروجی SVG چندنما در Worker وجود دارد | نقشه ساخت/نصب کامل، dimensioning حرفه‌ای، title block، GD&T، DWG/PDF و مدیریت revision هنوز کامل نیست |
| BIM | واردکردن IFC در مسیر فعال وجود دارد | IFC export ساخت‌یافته، IFC 4.3، LOD/LOI، COBie و خانواده‌های Revit اثبات نشده‌اند |
| کابین | مدل و اجزای پایه قابل توسعه‌اند | Cabin configurator با مواد، آینه، هندریل، نور و رندر واقع‌گرایانه وجود کامل ندارد |
| آسانسور گروهی | مدل پروژه و قطعات وجود دارد | ShaftWizard و Group Configurator خودکار و قابل‌اعتماد هنوز کامل نیست |
| پله‌برقی | مدل/محاسبات اولیه و Worker هندسی وجود دارد | آرایش‌های تک، موازی، ضربدری، قیچی، پیوسته و moving walks با نقشه و محاسبات کامل لازم است |
| محاسبات مهندسی | موتورهای آسانسور و پله‌برقی و برآوردهای مقدماتی وجود دارند | استاندارد/ویرایش/بند، فرض‌ها، uncertainty، provenance و تأیید مهندس باید به هر خروجی متصل شوند |
| اتوماسیون | API داخلی و پلتفرم تجاری در حال شکل‌گیری است | Excel mapping، ERP/SAP، تولید خودکار نقشه و API اتوماسیون هم‌سطح محصول مرجع وجود ندارد |

## ۴. نقص معماری با اولویت بالا

### CAD-01 — حذف بازسازی ظاهری

در `occtFeatureExecutor.ts` برای Featureهای فاقد نگاشت صریح، snapshot قبلی ممکن است بازگردانده شود. این رفتار نباید به‌عنوان rebuild موفق تلقی شود. باید نتیجه صریح `unsupported` یا `preserved-not-recomputed` برگردد و Featureهای وابسته تا زمان حل آن متوقف شوند.

**پذیرش:** تغییر پارامتر بالادستی نباید خروجی stale را به‌عنوان هندسه تازه معرفی کند؛ هر Feature باید وضعیت recomputed، preserved یا failed داشته باشد.

### CAD-02 — ارتقای Sketch Solver

- port انتخابی Householder QR و Jacobi SVD از PR #20، نه merge کل PR.
- تشخیص rank، condition number، under/over-constrained، redundant، contradictory و near-singular.
- مشتق تحلیلی برای قیود پرتکرار و fallback عددی محدود برای موارد دشوار.
- آزمون مرجع برای Line/Arc/Circle/Spline، tangency، coincidence، symmetry، equal، distance و angle.

**پذیرش:** نتایج با tolerance مشخص، DOF درست، و تشخیص قابل‌تکرار قیود ناسازگار.

### CAD-03 — Persistent Topology

- نگهداری lineage از OCCT Modified/Generated/Deleted و adjacency.
- hash فقط برای تشخیص/راهنمایی، نه هویت قطعی.
- حفظ شناسه پایدار یا اعلام unresolved؛ ممنوعیت اتصال خاموش نام توپولوژیک به وجه/لبه اشتباه.
- آزمون rebuild و lineage بعد از Boolean، Fillet، Chamfer، Shell، Loft و Pattern.

### CAD-04 — مونتاژ و تداخل

- مدل Joint با DOF و loop closure واقعی.
- تحلیل مکانیزم چندلینکی و قیود over-constrained.
- collision در وضعیت‌های میانی حرکت و swept-volume، نه فقط نمونه‌های زمانی پراکنده.
- گزارش contact/interference با tolerance، جفت قطعات، حجم تداخل و minimum distance.

### CAD-05 — محاسبات قابل ممیزی

هر خروجی باید شامل استاندارد و ویرایش، بند مرجع، ورودی‌ها و واحدها، فرض‌ها، فرمول، ضریب اطمینان، عدم‌قطعیت، نسخه موتور، منبع داده سازنده و بازبین باشد. تا زمان اعتبارسنجی مستقل، خروجی نباید تأییدیه طراحی، ساخت یا نصب تلقی شود.

### CAD-06 — زنجیره OCCT قابل اتکا

- self-host کردن JS glue و WASM با نسخه pin شده، hash/integrity و notice مجوز.
- timeout، cancellation، مدیریت حافظه و محدودیت حجم ورودی/خروجی در Executor.
- بررسی `valid`، solid count، volume و BREP قبل از ذخیره Feature.
- آزمون مرورگری با فایل‌های STEP/BREP واقعی و regression fixtureهای نسخه‌بندی‌شده.

## ۵. ترتیب پیشنهادی توسعه به سمت Lift Designer

1. تکمیل استقرار امن Backend و migrationهای P0؛ سپس محافظت از main و تعیین تکلیف PR #20.
2. Feature Graph و rebuild قطعی؛ حذف snapshot fallback خاموش.
3. Solver Sketch با QR/SVD و آزمون‌های مرجع.
4. Persistent topology و rebuildهای پیچیده.
5. Assembly/Joints/DOF و collision motion.
6. قطعات سازندگان با STEP واقعی، revision و provenance.
7. نقشه‌های ساخت/نصب، dimensioning، sections، GD&T و خروجی DWG/PDF.
8. IFC 4.3، LOD/LOI، COBie و تبادل Revit.
9. ShaftWizard، گروه آسانسور، cabin configurator و آرایش‌های پله‌برقی/moving walks.
10. اتوماسیون Excel/ERP/API، پورتال مرور و دانلود مدل/نقشه.
11. اعتبارسنجی مهندسی مستقل، آزمون موبایل/کارایی و انتشار پایدار.

## ۶. معیار اعلام نزدیک‌شدن به محصول مرجع

تا زمانی که تغییر پارامتر به‌صورت قابل‌تکرار و بدون snapshot stale تمام قطعات، مونتاژ، نقشه و گزارش محاسبات را بازسازی نکند؛ فایل‌های واقعی سازندگان و BIM را با lineage و property set معتبر ردوبدل نکند؛ و آزمون‌های مهندسی مرجع توسط مهندس واجد صلاحیت تأیید نشوند، نباید محصول را هم‌سطح Lift Designer یا آماده استفاده صنعتی معرفی کرد.

## ۷. شواهد وضعیت مخزن در زمان تهیه

- آخرین commit مبنا: `41d42af3d0a250ec316e9aa28b64a77258ec4381`.
- چهار GitHub Workflow روی همین commit موفق بودند.
- آرشیوهای Floot و Supabase از `main` حذف شده‌اند.
- PR #20 باز است، ۴۷ commit جلوتر و ۳۹ commit عقب‌تر از `main`؛ mergeable هنوز نامشخص است. ادغام مستقیم توصیه نمی‌شود.
- این بررسی فقط سورس، اسناد و شواهد CI را پوشش می‌دهد؛ آزمون میدانی آسانسور، تأیید محاسبات، بررسی زنده D1/Cloudflare و انتشار عمومی انجام نشده‌اند.

## 8. Stage 2 progress — 2026-12-23

**Validated implementation commit:** `3bd4635c92fa382c0ee5b5c71ad44d11634abb8b`

### Implemented and tested

- ShaftWizard now requires an explicit rated capacity in kg for freight, hospital, vehicle and industrial systems. Passenger, home and panoramic systems retain the project assumption of 75 kg per person.
- The wizard exposes optional counterweight envelope dimensions for traction systems and optional buffer envelope dimensions in the pit/terminal-space step. Blank values are explicitly described as preliminary defaults, not manufacturer selections.
- Wizard validation checks optional counterweight and buffer dimensions when supplied, including basic envelope bounds against the shaft.
- Hydraulic CAD assemblies no longer generate a counterweight by default. The part library hides the counterweight for hydraulic drive, manual insertion is rejected, and assembly validation flags a counterweight left in a hydraulic configuration.
- Hydraulic calculations ignore stale counterweight dimensions; switching the wizard to hydraulic clears those fields.
- ShaftWizard labels, validation messages and assumptions are now mapped through the Persian/English translation dictionaries; unknown translation keys fall back to their source text instead of rendering as `undefined`.

### Verification

- Main CI: success; all 26 test files passed, TypeScript and production build passed.
- Project-core quality: success; all 13 test files passed; full and production dependency audits both reported zero vulnerabilities.
- OCCT exact-contact smoke: success.
- OCCT WebAssembly integration: success.
- Production deployment: success for API and site Workers.

### Remaining Stage 2 gaps

- Bring machine-room arrangement (MR/MRL), machine placement and access clearances into the central parametric model; legacy form options alone are not sufficient.
- Add supported suspension/reeving configuration and distinguish traction machine/rope/sheave geometry from hydraulic jack, cylinder and power-unit arrangements.
- Make counterweight side/position, number of entrances, entrance side and door arrangement explicit model parameters rather than implicit envelope defaults.
- Add manufacturer-backed buffer type/stroke, rail sections/brackets, safety gear and governor selection with provenance and revision.
- Extend shaft diagnostics from simple envelope bounds to full 3D component clearance and interference checks, including pit and overhead zones.
- Ensure each new configuration parameter propagates to geometry, calculations, drawings and BOM from the same project revision, with stale outputs blocked.

**Next work item:** extend the central lift design schema and migration-safe defaults for machine-room/drive arrangement and installation configuration, then connect those parameters to ShaftWizard, CAD generation, diagnostics and revision-aware outputs. Keep all unverified dimensions and assumptions visibly preliminary; do not label them construction-ready.

