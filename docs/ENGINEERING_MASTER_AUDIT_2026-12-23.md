# ممیزی جامع و برنامه تکمیل بخش طراحی و مهندسی IlianaLift

- تاریخ ممیزی: 2026-12-23
- مخزن: `emanshahbaz405-gif/IlianaLift`
- شاخه هدف: `main` (تنها شاخه مجاز برای ادامه این کار)
- commit مبنا: `59adf970d71566bbb8c415330b11980f77362711`
- وضعیت تغییرات: این سند ممیزی و برنامه اجراست؛ به‌تنهایی ادعای تکمیل محصول یا تأیید مهندسی ندارد.
- سیاست انتشار: APK جدید ساخته نمی‌شود تا کل جریان طراحی، محاسبات، نقشه‌ها، کتابخانه قطعات و کنترل کیفیت تکمیل شود.

## 1. قواعد غیرقابل تغییر عملیات

1. تمام تغییرات مستقیم روی `main` انجام شوند.
2. شاخه جدید، PR جدید، مخزن موازی، اپ موازی یا مسیر دوم توسعه ایجاد نشود.
3. کدهای موجود قبل از افزودن قابلیت جدید بررسی و حفظ شوند؛ از بازنویسی بی‌دلیل CAD، OCCT، Three.js یا مدل پروژه خودداری شود.
4. Supabase و مسیرهای قدیمی Floot به‌عنوان زیرساخت فعال انتخاب نشوند؛ Backend مرجع سورس فعلی Cloudflare Worker + D1 است.
5. تست/buildهای پرهزینه فقط پس از تکمیل یک بسته منطقی از تغییرات اجرا شوند؛ APK نهایی یک بار در پایان ساخته شود.
6. هیچ محاسبه، قطعه، نقشه یا خروجی مفهومی به‌عنوان طراحی تأییدشده، نقشه ساخت یا گواهی انطباق معرفی نشود.

## 2. وضعیت واقعی مشاهده‌شده در main

### زیرساخت و رابط

- برنامه وب اصلی در `engineering-app/` و مبتنی بر React، TypeScript و Vite است.
- اپ اندروید از همان برنامه با Capacitor ساخته می‌شود؛ بنابراین باید parity وب/موبایل حفظ شود.
- صفحه‌های اصلی طراحی در `src/pages/DesignerPage.tsx` و `src/pages/AdvancedCadWorkbench.tsx` قرار دارند.
- اجزای تخصصی موجود شامل ShaftWizard، EscalatorWizard، EquipmentGroupConfigurator، EngineeringViewport، CadFeatureTree، CadConstraintPanel، CadInterchangePanel، EngineeringAnalysisPanel و EngineeringDesignReviewPanel هستند.
- ذخیره و نسخه‌بندی پروژه مهندسی از طریق Cloudflare Worker و D1 در کد پیش‌بینی شده است.
- README برنامه تصریح می‌کند که میزبانی عمومی/Preview فرانت‌اند هنوز تأییدشده نیست؛ وجود تنظیمات و کد استقرار، اثبات انتشار موفق نیست.

### مدل، هندسه و CAD

- مدل مرکزی پروژه در `src/engineering/engineeringProjectModel.tsx` قرار دارد.
- مدل پارامتریک و عبارات دارای واحد، گراف Feature، Sketch، اسمبلی و تاریخچه در سورس موجودند.
- Three.js و BVH برای نمایش و برخورد مش استفاده می‌شوند.
- OCCT WASM برای ساخت و ویرایش B-rep، عملیات حجم‌سازی، Boolean، Fillet/Chamfer، Shell، Loft/Sweep و تبادل هندسه استفاده می‌شود.
- انتخاب Face/Edge با persistent topology در مسیرهای پشتیبانی‌شده موجود است.
- فایل Worker محلی است، اما JavaScript glue و WASM هنوز از CDN عمومی jsDelivr بارگیری می‌شوند؛ کل زنجیره هنوز self-hosted نیست.
- Featureهای فاقد replay پشتیبانی‌شده باید به‌صراحت preserved/unsupported بمانند و نباید rebuild موفق تلقی شوند.

### محاسبات و اعتبارسنجی

- قاعده بار اسمی آسانسورهای نفر‌بر در مدل مرکزی ۷۵ کیلوگرم به‌ازای هر نفر است؛ ظرفیت سیستم‌های باربری/بیماربر/خودروبر باید مقدار صریح kg خود را حفظ کند.
- محاسبات مقدماتی کششی، هیدرولیک، پله‌برقی و برخی screeningهای سازه‌ای موجودند.
- مدارک منبع، revision، بازبین و تطبیق مقدار تأییدشده با مقدار جاری برای بخشی از ورودی‌ها پشتیبانی می‌شوند.
- فهرست شواهد ایمنی، ردیابی مدارک است و به‌تنهایی اثبات انطباق یا ایمنی نیست.
- مواردی مانند تحلیل کامل ریل با بار واقعی پاراشوت و تکیه‌گاه، خستگی طناب/فلکه، طراحی فشار سیلندر، تحلیل کامل خرپا/زنجیر پله‌برقی، ترمز و آزمون‌های ایمنی هنوز به داده و اعتبارسنجی تخصصی نیاز دارند.

### خروجی‌ها

- خروجی‌های موجود شامل SVG، DXF پاکتی، HLR برای B-rep، STEP AP242/XCAF، BREP، STL، GLB، IFC4 tessellated، BOM و گزارش‌های چاپی است.
- DXF فعلی برای برخی نماها مبتنی بر envelope است؛ نباید نقشه ساخت کامل تلقی شود.
- IFC فعلی tessellated است؛ معادل تبادل B-rep دقیق یا IFC با تمام نیازمندی‌های LOD/LOI/COBie نیست.
- نقشه‌های ساخت کامل با GD&T، تلرانس، علائم جوش، پرداخت سطح و زنجیره ابعادی هنوز شکاف دارند.

### کتابخانه سازندگان

- کاتالوگ مرجع برای Blain، Çelikray و Donghua و منابع سازندگان ثبت شده است.
- داده مرجع کاتالوگ، envelope منتشرشده و CAD native واردشده سه وضعیت متفاوت‌اند و باید جدا بمانند.
- هیچ قطعه‌ای بدون فایل/نقشه دقیق مدل انتخابی، revision، ابعاد بحرانی، تلرانس و بازبینی مستقل نباید manufacturer-verified اعلام شود.
- داده‌های Blain EV/KV/R10 و پاور یونیت‌ها باید حفظ شوند؛ دسته‌های هیدرولیک نباید با کاتالوگ کششی جایگزین شوند.

## 3. الگوهای مرجع و اصولی که باید اقتباس شوند

منابع عمومی رسمی بررسی‌شده:

- KONE Studio و ابزارهای برنامه‌ریزی آسانسور/پله‌برقی: https://www.kone.com/en-us/tools-downloads/cab-designer-tool.html
- KONE منابع CAD/BIM و ابزارهای معماران: https://www.kone.com/en-us/elevators-escalators/elevators/elevator-solutions-for-architects.html
- Schindler Plan: https://www.schindler.com/en/tools-resources/schindler-plan.html
- DigiPara Lift Designer: https://www.digipara.com/liftdesigner-features/
- DigiPara Standard: https://www.digipara.com/product/digipara-liftdesigner-standard/
- DigiPara Premium (آرایش‌های پله‌برقی و moving walks): https://www.digipara.com/product/digipara-liftdesigner-premium/

قابلیت‌های مرجع برای الگوبرداری:

1. پیکربندی هدایت‌شده بر مبنای نوع آسانسور، ظرفیت، تعداد توقف، سرعت، سفر، نوع محرکه، محل موتورخانه و آرایش تعلیق.
2. محاسبه و نمایش هم‌زمان ابعاد چاه، کابین، درب، فضای بالاسری، چاهک و فواصل نصب.
3. مدل سه‌بعدی و نقشه‌های دوبعدی همگام با یک مدل پارامتریک واحد.
4. تغییر سریع قطعه/بعد از روی نما یا مدل و به‌روزرسانی وابستگی‌ها.
5. گروه آسانسور، چاه‌های روبه‌رو، چند دستگاه و تنظیم مستقل هر دستگاه.
6. کتابخانه قطعات سازندگان با داده فنی، شناسه محصول، revision، فایل CAD و منبع قابل ردیابی.
7. کابین‌کانفیگوراتور شامل کف، دیوار، سقف، آینه، دستگیره، روشنایی، درب و متریال.
8. خروجی نقشه، BIM، مشخصات، BOM و اسناد قابل استفاده برای معمار، کارفرما، نصاب و سازنده.
9. پیکربندی پله‌برقی و moving walk با آرایش‌های متداول، نه صرفاً یک مقطع شیب‌دار.
10. گردش کار قابل فهم برای فروش/مشاوره و در عین حال عمق کافی برای مهندس.

## 4. اولویت‌های اجرایی و معیار پذیرش

### P0 — یکپارچگی مدل و صحت بازسازی

- یک منبع حقیقت برای پارامترها، واحدها، ابعاد، هندسه، BOM، نقشه و محاسبات حفظ شود.
- هر خروجی باید revision منبع را ثبت کند؛ خروجی قدیمی بعد از تغییر ورودی stale شود.
- Featureهای پشتیبانی‌نشده صریحاً preserved/unsupported بمانند.
- شکست یا stale شدن عملیات async نباید مدل جدیدتر را overwrite کند.
- ورودی‌های نامعتبر، واحد ناسازگار، dependency مفقود، حلقه وابستگی و شناسه توپولوژی unresolved باید قابل مشاهده باشند.

**پذیرش:** تغییر یک پارامتر مرجع، تمام خروجی‌های پشتیبانی‌شده را بازتولید کند یا دقیقاً مشخص کند کدام بخش قابل بازسازی نیست؛ هیچ snapshot قدیمی به‌عنوان خروجی تازه گزارش نشود.

### P1 — تجربه طراحی حرفه‌ای آسانسور

- تکمیل ShaftWizard برای کششی و هیدرولیک، MRL/MR، تعداد توقف، سفر، ظرفیت، سرعت، تعلیق، محل وزنه، درب و دسترسی‌ها.
- بررسی فواصل و تداخل کابین/وزنه/ریل/درب/بافر/چاهک/بالاسری با diagnostics.
- تکمیل گروه آسانسور، چاه‌های روبه‌رو و چند دستگاه.
- افزودن کابین‌کانفیگوراتور واقعی با قطعات و متریال قابل تعویض.
- جدا کردن حالت طراحی مفهومی، طراحی مبتنی بر داده سازنده و طراحی بازبینی‌شده.

**پذیرش:** پروژه نمونه از ورودی هدایت‌شده تا مدل سه‌بعدی، نماهای دوبعدی، مشخصات و BOM بدون ورود داده تکراری تولید شود.

### P2 — CAD و هندسه مهندسی

- حفظ Sketch solver و افزودن آزمون مرجع برای قیود و ابعاد؛ تفکیک قید هندسی Sketch از پارامترهای قطعه و Joint اسمبلی.
- تکمیل انتخاب مستقیم entity، مختصات دقیق، snap، grid، dimension و ویرایش چندگانه.
- حفظ منحنی‌های اصلی در مسیر Sketch-to-solid؛ polyline فقط برای نمایش یا fallback مجاز باشد.
- توسعه persistent topology و جلوگیری از جایگزینی خاموش Face/Edge اشتباه.
- تکمیل Feature replay و diagnostics برای primitive، extrusion، revolve، loft، sweep، Boolean، hole، fillet، chamfer، shell و pattern.
- بهبود مدیریت حافظه، cancellation، timeout و اندازه مدل در Worker.

**پذیرش:** fixtureهای واقعی و نسخه‌بندی‌شده برای عملیات اصلی OCCT ایجاد شوند و هندسه خروجی از نظر validity، solid count، حجم، واحد و lineage بررسی شود.

### P3 — اسمبلی و حرکت

- تکمیل اعتبارسنجی jointها و assembly graph، واحدها و محورهای محلی.
- گزارش DOF، حلقه‌ها، قیود redundant و نامعتبر.
- نمایش درخت مونتاژ، endpointهای هر Joint و وضعیت آن.
- شبیه‌سازی حرکت با baseline ثابت، کنترل پخش/توقف/گام و apply/restore صریح.
- گزارش continuity خطی و زاویه‌ای، frame ناموفق و محدودیت نمونه‌برداری.
- تفکیک واضح Mesh/BVH تقریبی، swept mesh و OCCT exact static/selected-frame checks.

**پذیرش:** مکانیزم‌های مرجع آسانسور و پله‌برقی با قطعات و اتصالات مستند، در ذخیره/بازیابی و حرکت تکرارپذیر باشند؛ خروجی نمونه‌برداری‌شده ادعای continuous collision proof نکند.

### P4 — محاسبات و ایمنی مهندسی

- برای هر محاسبه: فرمول، ورودی، واحد، فرض، منبع، استاندارد/ویرایش/بند، نسخه موتور و بازبین ثبت شود.
- پوشش کششی، هیدرولیک، موتور، فلکه، طناب، تعلیق، ترمز، گاورنر، پاراشوت، ریل، بافر و پله‌برقی با دامنه و محدودیت صریح گسترش یابد.
- screeningهای ساده از محاسبات طراحی کامل جدا باشند.
- فهرست شواهد ایمنی به مدارک آزمون، گواهی و بازبینی متصل شود.
- هیچ حد قبولی عمومی یا مقدار سازنده فرضی hardcode نشود.

**پذیرش:** آزمون‌های مرجع محاسبات، کنترل واحدها و مقایسه مستقل توسط مهندس واجد صلاحیت مستند شوند؛ تا آن زمان خروجی صرفاً مقدماتی باقی بماند.

### P5 — قطعات سازندگان و داده محصول

- ساختار واحد manufacturer / product family / model / revision / configuration.
- ذخیره منبع رسمی، سند، تاریخ، واحد اصلی، ابعاد بحرانی، تلرانس، ماده، جرم، interface و وضعیت evidence.
- ورود STEP/IGES و حفظ ساختار XCAF، نام‌ها، placement و واحد.
- مقایسه هندسه واردشده با نقشه ابعادی و تلرانس‌های صریح.
- نگهداری قطعات مرجع هیدرولیک Blain و گسترش کتابخانه با داده قابل اثبات.

**پذیرش:** هیچ قطعه مرجع یا envelope مفهومی به‌اشتباه native CAD یا verified معرفی نشود؛ revision و منبع در UI و BOM قابل مشاهده باشد.

### P6 — نقشه‌ها، BOM و BIM

- نقشه‌های پلان، مقطع، نما، چاه، کابین، درب، ریل و جانمایی تجهیزات با dimension chain، مقیاس، title block و revision.
- GD&T، fit/tolerance، علائم جوش و پرداخت سطح فقط با داده معتبر و قواعد مشخص.
- خروجی PDF/DXF و در صورت امکان DWG با تفکیک نقشه مفهومی و ساخت.
- BOM با تعداد، واحد، جرم، منبع، سازنده، مدل، revision، وضعیت هندسه و قیمت با timestamp.
- تکمیل IFC property sets، LOD/LOI، طبقه‌بندی، placement و آزمون interoperability؛ تفاوت tessellated و exact geometry در UI روشن باشد.

**پذیرش:** یک پروژه نمونه از مدل به نقشه‌ها، BOM و BIM صادر و در ابزارهای مقصد بازبینی شود.

### P7 — طراحی پله‌برقی و moving walk

- پیکربندی rise، inclination، step width، speed، pitch، پاگرد، pit، truss و drive/tension station.
- آرایش‌های single، parallel، crossed، shear، continuous و moving walk افقی/شیب‌دار.
- مدل مسیر step chain، handrail، sprocket، drive، brake، comb و safety zones.
- اتصال پارامترها به هندسه، محاسبات و نقشه‌ها.
- ظرفیت نفرات و انتخاب نهایی صرفاً با مدل و داده سازنده/استاندارد معتبر.

**پذیرش:** هر آرایش خروجی هندسی، گزارش محدودیت‌ها، فواصل و BOM مرتبط تولید کند و موارد پشتیبانی‌نشده را آشکار کند.

### P8 — تجربه کاربری وب و Android

- صفحه طراحی/مهندسی با مسیر روشن: انتخاب نوع تجهیز، تعریف پروژه، ورودی‌ها، مدل، بررسی، خروجی.
- تفکیک محیط کاربر عمومی، مهندس، همکار و مدیر؛ پروژه‌ها و مجوزها در backend مرجع.
- رابط واکنش‌گرا برای موبایل؛ ابزارهای دقیق CAD در صفحه‌های بزرگ در دسترس‌تر باشند.
- lazy-load برای CAD/OCCT و جلوگیری از بارگیری هسته سنگین در صفحات عمومی.
- حفظ parity قابلیت‌های اصلی در وب و Android؛ محدودیت‌های سخت‌افزاری موبایل آشکار باشند.

**پذیرش:** سناریوهای اصلی وب و APK نهایی روی دستگاه واقعی و با حساب/پروژه آزمایشی بررسی شوند.

## 5. توالی اجرای مستقیم روی main

1. ثبت baseline و ممیزی دقیق هر بخش و ارتباط آن با مدل مرکزی.
2. رفع P0 و ناسازگاری‌های پارامتر/Feature/revision.
3. تکمیل گردش کار طراحی آسانسور و گروه آسانسور.
4. تکمیل Sketch، Feature replay و هندسه OCCT.
5. تکمیل اسمبلی، حرکت و تداخل.
6. تکمیل محاسبات و evidence.
7. تکمیل قطعات سازندگان و ورود CAD.
8. تکمیل نقشه‌ها، BOM و BIM.
9. تکمیل پله‌برقی و moving walk.
10. تکمیل UX وب/Android، کارایی و کنترل دسترسی.
11. اجرای بسته نهایی CI و آزمون‌های مرورگر/OCCT؛ سپس یک APK release و آزمون دستگاه.

این ترتیب مانع از آن است که ظاهر یا APK زودتر از صحت مدل و خروجی‌های مهندسی نهایی شود.

## 6. معیار توقف/عدم ادعای تکمیل

تا وقتی یک مورد معیار پذیرش خود را نگرفته، در گزارش وضعیت «موجود در سورس»، «پیاده‌سازی‌شده ولی آزمون‌نشده»، «مقدماتی»، «نیازمند داده سازنده» یا «نیازمند اعتبارسنجی مستقل» ثبت شود. صرف وجود component، تست، فایل CAD یا خروجی export به معنی تأیید عملکرد عملیاتی نیست.

## 7. نتیجه این ممیزی

main شامل زیرساخت قابل‌توجهی برای مدل پارامتریک، CAD/OCCT، محاسبات، اسمبلی، کتابخانه سازندگان و خروجی‌هاست. شکاف اصلی، تکمیل و اعتبارسنجی گردش کار end-to-end و افزایش دقت داده‌های سازندگان/محاسبات/نقشه‌هاست؛ نه شروع یک پروژه جدید.

**این سند baseline اجرایی بخش طراحی و مهندسی است. تمام اصلاحات بعدی باید به‌صورت commit مستقیم روی `main` و با حفظ این معیارها انجام شوند.**

## 8. P0 closure record — 2026-12-23

**Validated application source commit:** `e24333b0ac44045b8ee84c4aef46cf6735eb4b0e`  
**Branch:** `main`

### Acceptance evidence

- **OCCT WebAssembly integration:** passed in Chromium, 4/4 tests. The run covered real OCCT BREP round-trip, Boolean, Fillet, Shell, Loft, topology/contact cases, assembly placement/scale and Feature Graph replay through the real OCCT worker executor. Reproducible BREP/geometry artifact: `occt-wasm-reference-fixtures`, artifact ID `17641483147`.
- **OCCT exact contact smoke:** passed, 2/2 browser tests.
- **Main CI:** passed. ESLint completed with 0 errors and 3 non-blocking warnings; TypeScript passed; 26 test files and 191 tests passed; Vite production build passed.
- **Project-core quality:** passed. 13 test files and 64 tests passed. The full npm dependency audit reported 0 vulnerabilities; production-only audit also reported 0.
- **Capacitor/plist compatibility:** passed on Node 22 with the pinned patched `plist@5.0.1`; runtime smoke checks for `plist`, `simple-plist`, `xcode` and the Capacitor CLI passed. The prior incompatible npm remediation suggestion was not used.
- **Feature invalidation:** changes to parametric expression definitions now invalidate active Feature output meshes and embedded snapshots. The regression test verifies stale status and removal of stale OCCT mesh/provenance.
- **BOM traceability:** BOM CSV now includes `Source Project Revision`, populated from the current project revision; the regression test checks every exported BOM row.
- **Export gating:** active Feature outputs with stale geometry or missing provenance remain excluded from DXF, BOM, IFC, OBJ, URDF and assembly export paths. Drawing-sheet HTML records the model revision; calculation results expose their source revision.
- **Production deployment:** the protected deployment workflow passed its live D1 schema/migration-ledger preflight, built the frontend and deployed both `ilianalift-api` and `ilianalift-site`. This workflow did not execute D1 migrations; it verified the existing production schema and migration ledger before deployment.

### Non-blocking observations

- Three ESLint warnings remain: Fast Refresh export warnings in `Elevator3DView.tsx` and `ElevatorSheet.tsx`, and a missing `lang` dependency warning in `DashboardPage.tsx`. They did not fail lint, typecheck, tests or build; they should be handled in the appropriate UI stabilization work.
- The P0 result establishes tested source/CI consistency and safe stale-output handling. It does **not** certify elevator calculations, manufacturer component selections, construction drawings, statutory compliance or installation safety.
- Existing drawing/export limitations remain: envelope-based DXF views and tessellated IFC are not full manufacturing drawings or exact B-rep BIM exchange. Independent engineering review and manufacturer evidence remain required.

### P0 disposition

**P0 is complete against the acceptance gates listed above. Stage 1 is closed.** The next implementation sequence is Stage 2: complete the professional elevator design environment and ShaftWizard, preserving the single parametric source of truth and revision/stale-output controls. APK creation remains deferred until the final release stage.

