> **Historical snapshot notice (2026-12-31):** This audit records the implementation state as of 2026-12-20. For current integration status, source reconciliation and remaining blockers, use [CENTRAL_MODEL_SINGLE_SOURCE_AUDIT_2026-12-26.md](CENTRAL_MODEL_SINGLE_SOURCE_AUDIT_2026-12-26.md) and [MANUFACTURER_SOURCE_VALIDATION_2026-12-30.md](MANUFACTURER_SOURCE_VALIDATION_2026-12-30.md). Do not treat the original "pending implementation" statements below as current status without reading those addenda.

# ممیزی فنی بخش مهندسی IlianaLift — 2026-12-20

## دامنه و روش

- مخزن: `emanshahbaz405-gif/IlianaLift`
- شاخه: `main`
- HEAD بررسی‌شده: `afa2ccfd73cb6ffa240cff35ba202f12fb1e7a9a`
- دامنه: Sketch و حل‌گر قیود، Feature Tree و recompute، اسمبلی و حرکت/تداخل، OCCT و تبادل STEP، کتابخانه قطعات سازندگان.
- روش این نوبت: بررسی ایستای سورس، ساختار فایل‌ها، مستندات و تست‌های موجود. در این ممیزی هیچ build، test، مرورگر یا عملیات هندسی واقعی اجرا نشده است؛ بنابراین وجود تست یا پیاده‌سازی در سورس به‌معنی قبولی عملیاتی نیست.
- سیاست تغییر: در زمان ممیزی هیچ کد اجرایی، وابستگی، تنظیمات Worker، دیتابیس یا تنظیمات انتشار تغییر داده نشده است.

## جمع‌بندی مدیریتی

بخش مهندسی از صفر شروع نمی‌شود. حل‌گر عددی Sketch، مدل Feature History، گراف وابستگی و rollback، حل‌گر مکانیزم، تشخیص تداخل مش، Worker واقعی OCCT، عملیات Boolean/Fillet و مسیر ورود/خروج STEP در سورس وجود دارند. مهم‌ترین کار باقیمانده، جایگزینی این زیرساخت‌های جزئی با یک جریان مهندسی منسجم، قابل بازتولید و قابل اعتبارسنجی است.

سه ریسک معماری که باید زودتر از افزودن قابلیت‌های ظاهری برطرف شوند:

1. چند مفهوم متفاوت «قید» در کد وجود دارد: قید هندسی Sketch، قید پارامتریک بین ابعاد قطعات، و Joint اسمبلی. این‌ها باید در رابط و مدل داده از هم تفکیک و به‌درستی به یک مدل پروژه متصل بمانند.
2. Feature graph و rollback وجود دارد، اما executor برای عملیات ناشناخته به snapshot قبلی برمی‌گردد؛ پس وجود تاریخچه برای همه Featureها تضمین نمی‌کند که همه آن‌ها واقعاً از ورودی‌های جاری بازسازی شوند.
3. Worker محلی است، اما JavaScript glue و WASM از jsDelivr بارگیری می‌شوند. در نتیجه هسته OCCT هنوز کاملاً first-party و مستقل از CDN نیست و دسترس‌پذیری، نسخه و سازگاری runtime یک ریسک انتشار باقی می‌ماند.

## 1. Sketch و حل‌گر قیود

### موجود در سورس

- مدل Sketch شامل polyline، circle، ellipse، arc و spline/NURBS است.
- حل‌گر عددی در `engineering-app/src/engineering/cadKernel.ts` از Jacobian تفاضل مرکزی، damping تطبیقی، حل کمترین مربعات QR با pivoting و تخمین رتبه با SVD ژاکوبی یک‌طرفه استفاده می‌کند.
- وضعیت under-constrained، fully-constrained، over-constrained و inconsistent، تعداد درجات آزادی، رتبه Jacobian، باقیمانده، وضعیت تکینگی و diagnostics برای قیود/ابعاد ثبت می‌شود.
- انواع متعددی از قیود هندسی از جمله horizontal، vertical، parallel، perpendicular، coincident، tangent، equal، concentric، distance، angle، midpoint، point-on-curve و fixed در مدل و residualها پشتیبانی شده‌اند.
- ابعاد driving فعلی شامل length، radius و diameter است.
- تست‌های مرجع برای DOF، redundancy، تناقض، تکینگی و برخی تماس‌های منحنی وجود دارند.

### شکاف‌ها و ریسک‌ها

- حل‌گر عددی موجود است، اما این به‌معنی حل‌گر کامل و هم‌سطح ابزارهای تجاری CAD نیست. برخی قیود spline/ellipse و تماس منحنی‌ها هنوز نمونه‌برداری عددی‌اند.
- مدل Dimension فعلی فقط length/radius/diameter را تعریف می‌کند؛ زاویه، فاصله افقی/عمودی، مختصات نقطه و ابعاد مرجع/غیرمحرک باید به‌عنوان نوع داده و semantics روشن تکمیل شوند.
- رابط Sketch در `CadAdvancedTools.tsx` ایجاد و ویرایش پایه را انجام می‌دهد، اما جریان انتخاب entity/segment/point برای هر قید هنوز محدود است؛ برای بعضی قیود، دو entity آخر به‌صورت خودکار انتخاب می‌شوند.
- ابزار ترسیم پایه با مختصات نسبی SVG کار می‌کند؛ شبکه، snap، مختصات دقیق، انتخاب چندگانه و ویرایش مستقیم نقاط/قوس‌ها هنوز به سطح CAD حرفه‌ای نرسیده‌اند.
- قیدهای پارامتریک `parametricCad.tsx` فقط offset و equal-size بین قطعات را حل می‌کنند؛ این‌ها نباید با قیدهای هندسی Sketch اشتباه گرفته شوند.

### نتیجه

**وضعیت: هسته عددی موجود؛ رابط و semantics ابعاد/قیود ناقص؛ نیازمند سخت‌سازی و اعتبارسنجی.**

## 2. Feature Tree و بازسازی وابستگی‌ها

### موجود در سورس

- `cadFeatureGraph.ts` گراف وابستگی را با تشخیص cycle، ورودی مفقود، dependency مفقود و چند Feature تولیدکننده یک خروجی می‌سازد.
- ترتیب توپولوژیک و فهرست downstream تولید می‌شود.
- recompute به‌صورت staged انجام می‌شود و در صورت شکست executor، خروجی اصلی برگردانده می‌شود.
- Featureها دارای active/suppressed/removed، inputPartIds، dependencies، outputPartId و parameters هستند.
- تست پنج‌مرحله‌ای برای انتشار تغییر upstream و rollback در شکست downstream موجود است.
- `occtFeatureExecutor.ts` برای build-sketch-solid، loft، Boolean، Hole، Offset، Fillet/Chamfer، Shell، Pattern، Transform و Primitive مسیرهای replay تعریف می‌کند.

### شکاف‌ها و ریسک‌ها

- executor برای workerType ناشناخته به snapshot ذخیره‌شده بازمی‌گردد. این fallback مانع از دست رفتن داده قدیمی است، اما **بازسازی پارامتریک واقعی نیست**.
- مسیر Sweep در executor پارامترهای profile/path را به Worker می‌فرستد، ولی در همه مسیرها ورودی‌های B-rep و provenance به یک الگوی واحد متصل نیستند.
- پارامترهای برخی Featureها از sketchها یا snapshot خوانده می‌شوند؛ باید تضمین شود ویرایش Sketch، همه Featureهای وابسته را با revision صحیح دوباره اجرا کند و نتیجه قدیمی async جایگزین نتیجه جدید نشود.
- UI خود تصریح می‌کند که بازسازی خودکار B-rep از پارامترهای قدیمی هنوز به همه انواع عملیات متصل نیست.
- تست‌های graph به‌تنهایی replay واقعی OCCT را ثابت نمی‌کنند؛ برای زنجیره‌های واقعی باید browser integration test و مقایسه حجم/توپولوژی اجرا شود.

### نتیجه

**وضعیت: گراف و تراکنش rollback موجود؛ replay کامل همه انواع Feature تأیید نشده است.**

## 3. اسمبلی، حرکت مکانیکی و تداخل

### موجود در سورس

- مدل Joint شامل fixed، revolute، slider، distance، cylindrical، screw، gear، belt، planar و ball است.
- اعتبارسنجی لینک‌ها، حل سینماتیک عددی، تحلیل درجات آزادی، residual، تشخیص قیود نامعتبر/متناقض و تشخیص حلقه‌ها در `cadKernel.ts` وجود دارد.
- شبیه‌سازی حرکت با driver joint و تولید frameها وجود دارد.
- تشخیص برخورد مش با three-mesh-bvh و بررسی مسیر جاروب‌شده با نمونه‌برداری زمانی وجود دارد.
- مسیر جداگانه OCCT برای بررسی دقیق B-rep در موقعیت فعلی قطعات وجود دارد؛ این مسیر از Boolean Common و فاصله هندسی استفاده می‌کند و خطای محاسبه را برخوردِ حل‌شده تلقی نمی‌کند.
- مستند `CAD_ASSEMBLY_OCCT_INTEGRATION.md` محدودیت بررسی دقیق به قطعات دارای B-rep و محدودیت بررسی مسیر حرکت به روش مش را ثبت کرده است.

### شکاف‌ها و ریسک‌ها

- برخورد دقیق OCCT برای وضعیت ایستا و قطعات B-rep ذخیره‌شده است؛ مسیر حرکت پیوسته هنوز از swept mesh sampling استفاده می‌کند و exact continuous collision detection نیست.
- مدل Joint از محورهای x/y/z و پارامترهای عددی استفاده می‌کند؛ تعریف کامل joint frames، datumها، مکانیزم‌های چندحلقه‌ای پیچیده و couplingهای سازنده‌محور باید با نمونه‌های واقعی آسانسور/پله‌برقی اعتبارسنجی شود.
- صرفاً وجود نام نوع Joint یا حل شدن یک fixture ساده، صحت مکانیزم واقعی، بارگذاری یا ایمنی را ثابت نمی‌کند.

### نتیجه

**وضعیت: حل‌گر مکانیزم و دو مسیر تشخیص تداخل موجود؛ اعتبارسنجی مکانیزم‌های واقعی و برخورد پیوسته ناقص.**

## 4. اتصال OCCT، حجم‌سازی و STEP

### موجود در سورس

- Worker در `engineering-app/public/workers/occt-cad-worker.js` از `occt-wasm@5.27.0` استفاده می‌کند و عملیات ساخت حجم از Sketch، primitive، Boolean fuse/cut/common، Hole، Loft، Sweep، Fillet، Chamfer، Shell، Pattern، Offset، Transform، import/export STEP/BREP/STL و XCAF assembly را پیاده‌سازی می‌کند.
- خروجی Worker شامل B-rep، مش نمایشی، حجم، bounding box، اعتبار shape و اطلاعات توپولوژی است.
- مسیرهای import/export در `CadInterchangePanel.tsx` به UI متصل شده‌اند؛ STEP AP242 و XCAF برای مونتاژ در نظر گرفته شده‌اند.
- تاریخچه تغییرات توپولوژی OCCT و registry نام‌های پایدار در `persistentTopology.ts` و `occtFeatureExecutor.ts` وجود دارد.
- تست مرورگر واقعی OCCT و مستند مرجع هندسه در `OCCT_WASM_REFERENCE_TESTS.md` تعریف شده‌اند.

### شکاف‌ها و ریسک‌ها

- `engineering-app/package.json` بسته `occt-wasm` را به‌عنوان dependency مستقیم ثبت نمی‌کند؛ Worker آن را از jsDelivr import می‌کند. نسخه در URL ثابت است، اما glue و WASM در مخزن/میزبانی first-party نگهداری نمی‌شوند.
- ساخت Worker به‌صورت fetch متن Worker و ایجاد Blob URL انجام می‌شود؛ هر عملیات Worker تازه می‌سازد و runtime را initialize می‌کند. هزینه cold-start، رفتار CSP/CORS، خطای CDN، timeout و فشار حافظه روی Android باید با آزمون واقعی اندازه‌گیری شود.
- عملیات واقعی در Worker نوشته شده‌اند، اما وجود branch کد به‌تنهایی pass بودن Boolean/Fillet/Shell/STEP را ثابت نمی‌کند. باید artifactهای آزمون مرورگر و import مجدد STEP در یک CAD مستقل بررسی شوند.
- باید کنترل شود که export STEP برای قطعه منفرد، واحد mm و schema AP242 را حفظ کند و خروجی اسمبلی واقعاً ساختار و placementها را منتقل کند.
- Fillet/Chamfer در Worker بر اساس edge index انتخاب می‌شوند؛ تا وقتی انتخاب یال به persistent topology ID متصل نشود، تغییر توپولوژی می‌تواند انتخاب قبلی را به یال دیگری منتقل کند.
- در عملیات Loft، تعداد حلقه‌های بسته تطبیق داده می‌شود؛ correspondence دقیق حلقه‌ها، orientation، guide curves و solid بودن خروجی نیازمند fixtureهای تکمیلی است.

### نتیجه

**وضعیت: اتصال واقعی OCCT و عملیات اصلی در سورس وجود دارد؛ runtime مستقل از CDN و قبولی عملیاتی/موبایل/Interoperability هنوز تأیید نشده است.**

## 5. کتابخانه قطعات سازندگان و اتصال به طراحی

### موجود در سورس/مستندات

- داده‌های مرجع ابعادی برای ریل T70/A و زنجیر پله‌برقی Donghua C-13T-14.29 ثبت شده‌اند.
- validator برای مقایسه envelope هندسه واردشده با ابعاد و تلرانس صریح وجود دارد.
- دفتر `MANUFACTURER_CAD_IMPORT_REGISTER.md` منابع سازنده، فرمت‌ها، وضعیت دریافت و معیارهای پذیرش را ثبت می‌کند.
- مسیر ورود STEP/XCAF به‌صورت کد وجود دارد و می‌تواند قطعات واردشده را به مدل پروژه اضافه کند.

### شکاف‌ها و ریسک‌ها

- تست‌های manufacturer فعلی داده منتشرشده و تبدیل واحد/ابعاد را کنترل می‌کنند؛ این تست‌ها اثبات نمی‌کنند فایل STEP واقعی سازنده دریافت و وارد شده باشد.
- در register، برای Blain EV100 فایل‌های IGS/SAT رسمی شناسایی شده‌اند، اما دریافت و اعتبارسنجی هندسه در این مخزن تأیید نشده است.
- برای ریل و زنجیر نیز رکوردهای فعلی catalogue-reference هستند؛ فایل native CAD واردشده و تأییدشده در register اعلام نشده است.
- یک کاتالوگ حرفه‌ای باید part number، سازنده، revision، واحد، منبع، وضعیت مجوز، فایل اصلی، هندسه نرمال‌شده، خواص مهندسی، سازگاری با نوع آسانسور/پله‌برقی و پارامترهای قابل‌انتخاب را ذخیره کند.
- باید مرز روشنی میان manufacturer-verified CAD، catalogue-reference، estimated geometry و user-created geometry وجود داشته باشد. داده تخمینی نباید به‌عنوان قطعه سازنده نمایش داده شود.

### نتیجه

**وضعیت: شواهد و داده مرجع سازندگان موجود؛ کتابخانه CAD تأییدشده و متصل به انتخاب/محاسبات طراحی هنوز کامل نیست.**

## ترتیب پیشنهادی اجرای اصلاحات

1. **یکپارچه‌سازی Sketch و ابعاد:** تثبیت مدل داده و semantics قیدها/ابعاد، اتصال انتخاب entity/segment/point، snap و مختصات دقیق، نمایش DOF و diagnostics در UI؛ بدون جایگزینی حل‌گر موجود.
2. **تکمیل Feature replay:** تعریف قرارداد ورودی/خروجی واحد برای هر Feature، حذف fallback خاموش به‌عنوان نتیجه موفق recompute، revision-aware recompute و تست زنجیره واقعی OCCT.
3. **سخت‌سازی اسمبلی:** تعریف joint frames و نمونه‌های مرجع واقعی آسانسور/پله‌برقی؛ حفظ BVH برای broad phase و B-rep دقیق برای narrow phase؛ مشخص کردن محدودیت swept collision.
4. **پایدارسازی OCCT:** دریافت و pin کردن artifact دقیق package، ثبت digest و notices، میزبانی first-party glue/WASM، افزودن timeout/cancellation/lifecycle و آزمون واقعی Android؛ سپس بررسی STEP round-trip با CAD مستقل.
5. **کتابخانه سازندگان:** دریافت فایل‌های رسمی، ثبت provenance و مجوز، اعتبارسنجی B-rep و خواص، و اتصال پارامترهای قطعات به طراحی و BOM.

## گیت‌های پذیرش قبل از ادعای تکمیل

- Sketch: تست‌های analytic و numerical با انتظار/تلرانس ثبت‌شده، قیدهای متناقض و افزونه، DOF و ویرایش ابعاد driving.
- Feature Tree: زنجیره حداقل سه عملیات واقعی OCCT، تغییر پارامتر upstream، save/reload و rollback در شکست.
- Assembly: مکانیزم مرجع آسانسور و پله‌برقی، حرکت چندوضعیتی، DOF مورد انتظار، تشخیص تماس/برخورد و تست نزدیک singularity.
- OCCT: هندسه مرجع با حجم/ابعاد تحلیلی، Boolean، Fillet، STEP export/import مستقل، آزمون Android و memory lifecycle.
- Manufacturer library: فایل رسمی قابل ردیابی، hash، revision، license status، B-rep validity، تطبیق نقشه و تأیید انسانی.

## اسناد موجودی که باید حفظ و تکمیل شوند

- `docs/SKETCH_SOLVER_TOPOLOGY_DEPENDENCY_PLAN.md`
- `docs/CAD_KERNEL_VALIDATION_PLAN.md`
- `docs/CAD_ASSEMBLY_OCCT_INTEGRATION.md`
- `docs/OCCT_INTEGRATION_DESIGN.md`
- `docs/OCCT_ASSET_SELF_HOSTING.md`
- `docs/OCCT_WASM_REFERENCE_TESTS.md`
- `docs/MANUFACTURER_CAD_IMPORT_REGISTER.md`

این ممیزی جایگزین اسناد فوق نیست؛ وضعیت مشاهده‌شده در سورس فعلی را به آن‌ها متصل می‌کند. تست/build در این نوبت اجرا نشده و هیچ قابلیت جدیدی به‌عنوان production-ready اعلام نمی‌شود.
