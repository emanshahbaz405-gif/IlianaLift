# برنامه اصلاحی اجرایی IlianaLift

تاریخ تهیه: 2026-12-13  
مخزن مرجع: `emanshahbaz405-gif/IlianaLift`  
شاخه مبنا: `main`  
هدف محصول: پلتفرم تجاری آسانسور/پله‌برقی به‌همراه CAD و محاسبات مهندسی مستقل، با هدف نزدیک‌شدن مرحله‌ای به توانمندی‌های Lift Designer.

> **یادداشت وضعیت — 2027-01-02:** این سند snapshot تاریخی 2026-12-13 است و نباید بدون تطبیق با وضعیت فعلی اجرا شود. به‌ویژه P0-01 درباره PR شماره 20 دیگر وضعیت جاری نیست: در ممیزی فعلی PR بازی مشاهده نشد و محتوای Stage 5 در main نسخه‌های جدیدتر دارد. وضعیت جاری شاخه‌ها، CI و گیت‌های مهندسی در `docs/PROJECT_REPOSITORY_AUDIT_2027-01-02.md` آمده است. آخرین CI روی commit `8afacb7af13b078d360b5ae5e4bb5e7931afa8a5` موفق شده؛ عبارت‌های تاریخی «هیچ تست/Build اجرا نشده» فقط درباره زمان تهیه این سند معتبرند.

## وضعیت و قواعد این برنامه

این سند از ممیزی سورس شاخه `main`، پوشه‌های تاریخی Floot/Supabase، پیکربندی Cloudflare و وضعیت Pull Requestها تهیه شده است. این سند «برنامه اصلاح» است، نه ادعای تکمیل اصلاحات.

- فقط `engineering-app/` و `cloudflare/worker/` منبع runtime فعال هستند.
- Cloudflare Worker و D1 معماری Backend ثبت‌شده در سورس‌اند؛ اتصال زنده Production، DNS و انتشار Frontend هنوز با این ممیزی اثبات نشده‌اند.
- هیچ migration قدیمی Supabase یا endpoint قدیمی Floot نباید اجرا یا دوباره متصل شود.
- هیچ تست، Build، انتشار یا تغییر داده زنده در تهیه این سند اجرا نشده است.
- معیارهای پذیرش زیر باید پیش از اعلام تکمیل، با تست خودکار و آزمون end-to-end اثبات شوند.
- اولویت P0 یعنی مانع ایمنی/یکپارچگی/آماده‌سازی نسخه؛ P1 یعنی قابلیت اصلی محصول؛ P2 یعنی کیفیت و توسعه‌پذیری.

## ۱. خلاصه شکاف‌ها

| اولویت | حوزه | نقص اصلی | مقصد اصلاح |
|---|---|---|---|
| P0 | یکپارچگی Git | PR شماره 20 باز و ادغام‌نشده؛ GitHub آن را در لحظه ممیزی mergeable=false گزارش می‌کرد | بررسی اختلاف و حل تعارض قبل از هر ادغام |
| P0 | هویت و مجوز | فقط `is_admin` وجود دارد؛ نقش‌های customer/partner/admin و تغییر نقش کامل نیست | Worker + D1 + AuthContext |
| P0 | OTP تماس | جریان OTP پیامکی در Worker و UI فعال اثبات نشده | Worker + فرم تماس + ذخیره چالش OTP |
| P0 | تجارت | استعلام، مشاوره، پیش‌فاکتور، سفارش و خدمات پس از فروش وجود کامل ندارند | صفحات React + API + D1 |
| P0 | انتشار | Worker در workers.dev مستقر است اما با main جاری همگام‌بودن آن اثبات نشده؛ DNS دامنه رکوردی نداشت و Frontend hosting اثبات نشده است | hosting + workflow انتشار + دامنه |
| P1 | CAD | ادغام کامل Feature Graph با OCCT و پوشش عملی همه عملیات ناقص است | مدل مرکزی + executor + worker |
| P1 | Sketch | Jacobian تحلیلی و qualification کامل حل‌گر اثبات نشده | solver + آزمون مرجع |
| P1 | توپولوژی | lineage در تمام Boolean/Fillet/Shell/Loftها و rebuildهای پیچیده تضمین نشده | persistentTopology + OCCT history |
| P1 | مونتاژ | حل عددی حلقه‌بسته و تحلیل کامل درجات آزادی مکانیزم اثبات نشده | cadKernel + cadAdvanced |
| P1 | محاسبات | خروجی‌ها مقدماتی‌اند، نه محاسبات طراحی تأییدشده | calculation engine + standards/provenance |
| P1 | قطعات سازندگان | داده‌های مرجع هنوز معادل CAD بومی تأییدشده نیستند | import register + STEP intake + reviewer |
| P1 | نقشه | خروجی‌ها به نقشه کامل ساخت/نصب و GD&T نمی‌رسند | drawing pipeline |
| P1 | دارایی OCCT | worker محلی است اما JS/WASM از CDN خارجی بارگیری می‌شود | self-hosted versioned assets |
| P1 | ذخیره CAD | سقف سند برنامه‌ای و ذخیره مش/B-rep باید در بار واقعی اعتبارسنجی شود | snapshot store + در صورت نیاز R2 |
| P2 | ساختار کد | چند مسیر helper و facade با نام‌های هم‌پوشان وجود دارند | canonical module map |
| P2 | زبان/UX | پوشش واقعی همه رشته‌ها، فرم‌ها و صفحات انگلیسی و موبایل نیازمند آزمون است | i18n + visual QA |
| P2 | مدیریت سازمانی | مدیریت مشتری، همکار، پروژه و دسترسی تیمی کامل نیست | admin/partner workflows |

---

## ۲. کارهای P0 — پیش‌نیازهای ضروری

### P0-01 — تعیین تکلیف PR شماره 20 و تثبیت شاخه اصلی

**شواهد**
- PR: `#20 CAD Stage 5: curve-aware Sketch solver foundations`
- شاخه: `stage-5-sketch-solver-curves-20261212`
- وضعیت هنگام ممیزی: open، ادغام‌نشده، 47 commit، 14 فایل تغییرکرده، GitHub مقدار `mergeable=false` برگرداند.
- HEAD شاخه PR: `94e7cca6128403ccf9909f907714afcb716d9a89`
- HEAD مبنای main هنگام بازبینی PR: `7403fdf964dc817fe28a82d201e16bc1df76700d`
- چهار workflow روی main در commit `60161a6c12beba74c3ce8237ceff24bb20cd97b0` موفق بودند؛ این موفقیت، قبولی PR head را ثابت نمی‌کند.

**فایل‌های درگیر**
- `docs/MANUFACTURER_CAD_IMPORT_REGISTER.md`
- `docs/SKETCH_SINGULARITY_AND_FEATURE_REBUILD_REFERENCE.md`
- `docs/SKETCH_SOLVER_TOPOLOGY_DEPENDENCY_PLAN.md`
- `engineering-app/package.json`
- `engineering-app/src/components/cad/CadAdvancedTools.tsx`
- `engineering-app/src/engineering/cadAdvanced.tsx`
- `engineering-app/src/engineering/cadKernel.ts`
- `engineering-app/src/engineering/manufacturerCadValidation.ts`
- `engineering-app/tests/cadFeatureGraphRebuild.test.ts`
- `engineering-app/tests/cadKernelRegression.test.ts`
- `engineering-app/tests/manufacturerCadValidation.test.ts`
- `engineering-app/tests/manufacturerReferenceComponents.test.ts`
- `engineering-app/tests/occt/occt-wasm.integration.spec.mjs`
- `engineering-app/tests/sketchSingularityReference.test.ts`

**وابستگی‌ها**
GitHub PR diff، شاخه main، GitHub Actions، OCCT WebAssembly و آزمون‌های Vitest/Playwright.

**راه‌حل**
1. diff کامل PR با main بررسی و تغییرات جدید main در شاخه PR ادغام/rebase شوند.
2. علت `mergeable=false` با مقایسه فایل‌به‌فایل تعیین شود؛ هیچ merge اجباری انجام نشود.
3. تست‌های PR head جدا از main اجرا شوند.
4. نتایج solver، Feature Graph و OCCT واقعی در گزارش CI ثبت شوند.
5. پس از حل تعارض و قبولی همه کنترل‌ها، PR برای تأیید مالک آماده شود؛ ادغام و انتشار نیازمند مجوز جداگانه است.

**معیار پذیرش**
- PR بدون conflict و قابل merge باشد.
- هر 4 workflow اصلی روی همان head نهایی موفق باشند.
- آزمون واقعی Graph→OCCT با اجرای Featureهای وابسته و rollback در شکست downstream موفق باشد.
- تست‌های near-singular، redundant، zero-length و recovery نتیجه پایدار و قابل تکرار داشته باشند.
- هیچ نتیجه CI مربوط به main به‌جای نتیجه PR گزارش نشود.

### P0-02 — نقش‌ها و مجوزهای واقعی

**شواهد**
- `cloudflare/worker/src/index.js` مسیر `GET /api/admin/users` را با `is_admin` محافظت می‌کند.
- `engineering-app/src/lib/profiles.ts` فهرست کاربران مدیر را مصرف می‌کند.
- `engineering-app/src/auth/AuthContext.ts` و `AuthProvider.tsx` زمینه حساب کاربر را به UI می‌دهند.
- مدل فعلی D1 فقط boolean مدیر دارد؛ نقش مستقل customer/partner/admin و endpoint امن تغییر نقش در Worker بررسی‌شده موجود نیست.
- صفحه مدیریت Floot در `floot-app/pages/admin.tsx` فقط مرجع UX است و endpointهایش به Floot/Kysely وابسته‌اند.

**فایل‌های درگیر**
- `cloudflare/worker/src/index.js`
- `cloudflare/worker/src/index.test.js`
- `cloudflare/worker/src/auth.test.js`
- `cloudflare/worker/migrations/0001_baseline.sql` و migration جدید نسخه‌دار
- `engineering-app/src/auth/AuthContext.ts`
- `engineering-app/src/auth/AuthProvider.tsx`
- `engineering-app/src/lib/profiles.ts`
- `engineering-app/src/pages/DashboardPage.tsx`
- صفحه/کامپوننت جدید پنل مدیر

**وابستگی‌ها**
Cloudflare D1، session cookie فعلی، endpointهای Worker، نقش‌های محصول و مالکیت پروژه.

**راه‌حل**
1. مدل role با مقادیر customer، partner و admin به D1 اضافه شود؛ مقدار پیش‌فرض ثبت‌نام customer باشد.
2. ارتقای نقش فقط توسط مدیر و از مسیر Worker انجام شود؛ هرگز به مقدار role ارسالی از مرورگر اعتماد نشود.
3. bootstrap اولین مدیر با روش یک‌باره و امن خارج از ثبت‌نام عمومی انجام شود.
4. جلوگیری از حذف/تنزل آخرین مدیر با transaction/قفل منطقی و کنترل هم‌زمانی.
5. همکار فقط پروژه‌های واگذارشده یا مجاز را ببیند؛ مشتری فقط پروژه‌های خودش را ببیند؛ مدیر دسترسی مدیریتی audit‌شده داشته باشد.
6. تغییر نقش، دعوت همکار، تعلیق حساب و تغییر دسترسی در audit log ثبت شود.

**معیار پذیرش**
- ثبت‌نام عمومی همیشه customer بسازد.
- مشتری نتواند endpoint مدیر یا پروژه دیگران را بخواند/تغییر دهد.
- همکار نتواند پروژه بدون assignment را ببیند.
- فقط مدیر مجاز به تغییر نقش باشد.
- تنزل آخرین مدیر حتی در دو درخواست هم‌زمان ناممکن باشد.
- تست‌های 401، 403، 404، مالکیت، role escalation و audit log موفق باشند.

### P0-03 — OTP پیامکی برای فرم تماس

**شواهد**
در endpointهای Worker بررسی‌شده، مسیرهای ثبت‌نام/ورود ایمیلی و پروژه‌ها موجودند؛ مسیر کامل `send-otp` و `verify-otp` برای فرم تماس در کد فعال اثبات نشده است. درخواست قبلی محصول نیز OTP پیامکی برای فرم تماس را مشخص کرده است.

**فایل‌های درگیر**
- `engineering-app/src/pages/HomePage.tsx` یا کامپوننت تماس فعلی
- `engineering-app/src/lib/api.ts`
- `cloudflare/worker/src/index.js`
- `cloudflare/worker/src/index.test.js`
- migration نسخه‌دار جدید برای challenge/attempt/expiry یا طراحی معادل
- تنظیمات secret ارائه‌دهنده پیامک در Cloudflare (فقط secret store، نه Git)

**وابستگی‌ها**
ارائه‌دهنده پیامک، Cloudflare Worker، D1، ساعت انقضا، rate limit و شماره موبایل استانداردشده.

**راه‌حل**
1. دو endpoint فقط POST و JSON با قرارداد مشخص ایجاد شوند: `POST /send-otp` و `POST /verify-otp` یا مسیرهای هم‌سبک زیر `/api/contact/...`.
2. تبدیل ارقام فارسی/عربی به انگلیسی و تبدیل پیش‌شماره‌های +98/0098/98 به 0؛ فقط `^09\\d{9}$` پذیرفته شود.
3. OTP تصادفی، کوتاه‌عمر، یک‌بارمصرف و به challenge شناسه‌دار متصل باشد؛ خود کد OTP به‌صورت متن خام ذخیره نشود.
4. محدودیت ارسال مجدد، تلاش ناموفق، IP/شماره، انقضا و مصرف یک‌باره اعمال شود.
5. فرم تماس تا تأیید موفق، ارسال درخواست نهایی را نپذیرد.
6. کلید API پیامک فقط در Cloudflare secret configuration نگهداری شود.

**معیار پذیرش**
- شماره نامعتبر هیچ پیامکی ارسال نکند.
- OTP منقضی، اشتباه، تکراری یا مصرف‌شده رد شود.
- محدودیت ارسال و تلاش قابل آزمون باشد.
- شماره تأییدشده به همان درخواست تماس متصل بماند.
- هیچ secret یا OTP خام در log، پاسخ API یا Git ظاهر نشود.

### P0-04 — گردش‌کار تجاری و ارتباط با مشتری

**فایل‌های درگیر**
- `engineering-app/src/pages/HomePage.tsx`
- `engineering-app/src/pages/DashboardPage.tsx`
- `engineering-app/src/i18n/translations.ts`
- `cloudflare/worker/src/index.js`
- `cloudflare/worker/src/index.test.js`
- migrationهای D1 جدید
- صفحات/کامپوننت‌های جدید consultation، inquiry، quotation، order و service

**وابستگی‌ها**
مدل مشتری، OTP تماس، role model، مالکیت پروژه، شماره پیگیری، وضعیت‌های گردش‌کار و audit log.

**راه‌حل**
1. درخواست مشاوره مستقل از ثبت‌نام و با شماره تماس تأییدشده ثبت شود.
2. استعلام قیمت به مشتری و پروژه/دسته تجهیزات مرتبط شود.
3. پیش‌فاکتور دارای شماره یکتا، نسخه، اقلام، اعتبار زمانی، وضعیت و تاریخچه تغییرات باشد.
4. سفارش فقط از پیش‌فاکتور تأییدشده ایجاد شود و مراحل آن قابل رهگیری باشد.
5. پروژه‌ها به مشتری و همکار مسئول تخصیص داده شوند.
6. خدمات پس از فروش شامل دستگاه، محل نصب، تاریخچه بازدید، خرابی، قطعه تعویض‌شده و وضعیت رسیدگی باشد.
7. تمام تغییرات حساس توسط actor و زمان در audit log ثبت شوند.

**معیار پذیرش**
- درخواست مشاوره بدون حساب کاربری و با OTP معتبر ثبت شود.
- مشتری فقط درخواست‌ها/پیش‌فاکتورها/سفارش‌های خودش را ببیند.
- مدیر بتواند همه رکوردها را جست‌وجو و وضعیت را تغییر دهد.
- شماره استعلام، پیش‌فاکتور و سفارش یکتا و تاریخچه آن‌ها غیرقابل بازنویسی بی‌ردپا باشد.
- حذف یا تغییر وضعیت رکوردهای مالی audit شود.

### P0-05 — انتشار قابل استفاده و وضعیت دامنه

**فایل‌های درگیر**
- `engineering-app/package.json`
- `engineering-app/vite.config.ts` (در صورت نیاز)
- `.github/workflows/*`
- `cloudflare/worker/wrangler.jsonc`
- `cloudflare/worker/wrangler.preview.jsonc`
- `engineering-app/src/lib/api.ts`
- `README.md` و `docs/ARCHITECTURE.md`

**وابستگی‌ها**
میزبانی static frontend، Cloudflare Worker، D1، دامنه و DNS، CORS و Cookie policy.

**راه‌حل**
1. مقصد میزبانی Frontend و روش deploy با توجه به هزینه/سهمیه انتخاب و ثبت شود.
2. Preview و Production از هم جدا بمانند.
3. workflow انتشار مستقل از quality CI باشد و فقط پس از تأیید مالک deploy کند.
4. دامنه API و Frontend، origin مجاز، Secure/SameSite cookie و CORS به‌صورت end-to-end بررسی شوند.
5. rollback نسخه Frontend و Worker مستند شود.

**معیار پذیرش**
- URL عمومی از دستگاه خارج از محیط توسعه باز شود.
- ثبت‌نام/ورود، ذخیره و بازیابی پروژه روی دامنه واقعی کار کند.
- هیچ درخواست Production به localhost یا Preview نرود.
- deploy فقط از commit تأییدشده و قابل rollback انجام شود.
- سلامت DNS و TLS از بیرون شبکه توسعه تأیید شود.

---

## ۳. کارهای P1 — تکمیل CAD و مهندسی

### P1-01 — Feature Graph واقعی و بازسازی OCCT

**فایل‌های درگیر**
- `engineering-app/src/engineering/cadFeatureGraph.ts`
- `engineering-app/src/engineering/occtFeatureExecutor.ts`
- `engineering-app/src/engineering/engineeringProjectModel.tsx`
- `engineering-app/public/workers/occt-cad-worker.js`
- `engineering-app/src/pages/AdvancedCadWorkbench.tsx`
- `engineering-app/tests/cadFeatureGraphRebuild.test.ts`
- `engineering-app/tests/occt/occt-wasm.integration.spec.mjs`

**وابستگی‌ها**
OCCT WASM، Feature Graph، B-rep snapshots، topology evolution، source part/sketch IDs.

**راه‌حل**
- تمام Featureهای پشتیبانی‌شده از UI به worker operation map شوند؛ عملیات unsupported باید صریح fail شوند، نه اینکه silently fallback کنند.
- upstream parameter change، ordered replay، suppression، rollback و حفظ روابط منبع/خروجی end-to-end بررسی شوند.
- recompute نباید با snapshot قدیمی یا mesh ناقص به‌عنوان موفق گزارش شود.

**معیار پذیرش**
- تغییر پارامتر Feature بالادستی، تمام فرزندان وابسته را به ترتیب بازسازی کند.
- خطای Feature میانی، زنجیره را به حالت معتبر قبلی برگرداند.
- B-rep نهایی معتبر، حجم مثبت و topology lineage قابل ردیابی داشته باشد.
- تست‌های واقعی worker از fixtureهای mock جدا گزارش شوند.

### P1-02 — حل‌گر Sketch

**فایل‌های درگیر**
- `engineering-app/src/engineering/cadKernel.ts`
- `engineering-app/src/engineering/sketchCurves.ts`
- `engineering-app/src/components/cad/CadConstraintPanel.tsx`
- `engineering-app/src/components/cad/CadAdvancedTools.tsx`
- `engineering-app/tests/cadKernelRegression.test.ts`
- `engineering-app/tests/sketchSingularityReference.test.ts`

**وابستگی‌ها**
حل عددی، residual، Jacobian، rank/SVD، degrees of freedom، مدل Arc/Spline و قیود هندسی.

**راه‌حل**
- تغییرات PR20 شامل Householder QR و Jacobi SVD پس از حل تعارض و آزمون روی main وارد شوند.
- finite-difference Jacobian به‌عنوان محدودیت فعلی مستند بماند؛ در مرحله بعد مشتق تحلیلی برای قیود اصلی پیاده‌سازی شود.
- قیود ثابت، افقی/عمودی، هم‌خطی، مماس، عمود، موازی، مساوی، فاصله، زاویه، شعاع و coincident با درجات آزادی مرجع آزمون شوند.
- تشخیص contradictory، redundant، under-constrained، over-constrained و singular از هم تفکیک شود.

**معیار پذیرش**
- نتیجه برای ورودی یکسان deterministic باشد.
- DOF و residual با نمونه‌های مرجع مستقل منطبق باشند.
- حل‌گر در نزدیکی singularity واگرا یا مختصات NaN تولید نکند.
- قید متناقض به‌عنوان success گزارش نشود.
- Arc و NURBS با کنترل وزن/گره معتبر و آزمون لبه‌ای پشتیبانی شوند.

### P1-03 — Persistent Topology و lineage

**فایل‌های درگیر**
- `engineering-app/src/engineering/persistentTopology.ts`
- `engineering-app/public/workers/occt-cad-worker.js`
- `engineering-app/src/engineering/occtFeatureExecutor.ts`
- `engineering-app/tests/persistentTopology.test.ts`
- `engineering-app/tests/occt/occt-wasm.integration.spec.mjs`

**وابستگی‌ها**
OCCT Modified/Generated/Deleted history، indexed subshapes، adjacency و registry نسخه‌دار.

**راه‌حل**
- hash فقط به‌عنوان hint استفاده شود، نه هویت قطعی.
- relationهای unchanged/modified/generated/deleted/merged/unresolved برای face/edge/vertex نگهداری شوند.
- عملیات پیچیده با تغییر تعداد/ترتیب face و edge بررسی شوند.
- اگر lineage مبهم است، مرجع downstream به unresolved تبدیل شود و کاربر اخطار روشن بگیرد؛ انتخاب اشتباه خاموش ممنوع.

**معیار پذیرش**
- lineage در زنجیره‌های Loft→Fillet→Boolean، Fillet→Boolean و Boolean→Shell قابل بازبینی باشد.
- شناسه face/edge حذف‌شده به‌اشتباه به سطح دیگری متصل نشود.
- rebuild پارامتریک و تغییر topology، ارجاع Sketch/Feature را با وضعیت قابل توضیح نگه دارد.

### P1-04 — مونتاژ و مکانیزم

**فایل‌های درگیر**
- `engineering-app/src/engineering/cadKernel.ts`
- `engineering-app/src/engineering/cadAdvanced.tsx`
- `engineering-app/src/components/cad/EngineeringViewport.tsx`
- `engineering-app/src/components/cad/CadAdvancedTools.tsx`
- `engineering-app/tests/cadKernelRegression.test.ts`

**وابستگی‌ها**
Joint graph، قیود ثابت/مفصلی/لغزشی/چرخشی، حلقه بسته، Jacobian و تحلیل DOF.

**راه‌حل**
- حل حلقه‌بسته عددی و closure error اضافه شود.
- درجات آزادی هر لینک و مکانیزم با rank ژاکوبین محاسبه شود.
- حرکت جاروب‌شده برای برخورد، با محدودیت روش نمونه‌برداری فعلی، به‌صورت صریح نمایش داده شود؛ ادعای continuous collision detection بدون الگوریتم CCD ممنوع.
- اتصال‌های gear/belt/screw و coupling در نمونه‌های مرجع آزمون شوند.

**معیار پذیرش**
- مکانیزم‌های باز و حلقه‌بسته با مقادیر مرجع DOF درست گزارش شوند.
- حلقه بسته در طول حرکت از tolerance تعریف‌شده خارج نشود.
- transform گروهی، قیود داخلی و اتصال‌های خارجی را حفظ کند.
- برخوردهای عبوری بین فریم‌ها با تست حرکت جاروب‌شده شناسایی شوند یا محدودیت روش روشن اعلام شود.

### P1-05 — محاسبات آسانسور و پله‌برقی

**فایل‌های درگیر**
- `engineering-app/src/engineering/liftDesignEngine.tsx`
- `engineering-app/src/engineering/escalatorDesignEngine.tsx`
- `engineering-app/src/engineering/engineeringAnalysis.ts`
- `engineering-app/src/lib/elevatorCalculations.ts`
- `engineering-app/src/components/cad/EngineeringAnalysisPanel.tsx`
- `engineering-app/src/components/cad/EngineeringDesignReviewPanel.tsx`
- `engineering-app/src/engineering/manufacturerEvidence.ts`

**وابستگی‌ها**
استاندارد و ویرایش مشخص، داده سازنده، load case، material properties، safety factors، نسخه موتور و بازبینی متخصص.

**راه‌حل**
- موتورهای فعلی با برچسب preliminary باقی بمانند تا هر محاسبه به استاندارد/مرجع معتبر متصل شود.
- برای آسانسور: بار نامی، جرم کابین/وزنه، سیم‌بکسل، کشش و اصطکاک، شتاب/کاهش سرعت، توان/گشتاور، ریل و براکت، بافر، ترمز، فضای چاه و load cases.
- برای پله‌برقی: زنجیر، کشش/خستگی، رولر/ریل، بار پله، خرپا، موتور/گیربکس، ترمز و الزامات ایمنی.
- هر گزارش شامل ورودی، واحد، فرض، فرمول، استاندارد/بند/ویرایش، محدوده اعتبار، عدم‌قطعیت، نسخه engine و reviewer باشد.
- استاندارد یا حد پذیرش نباید حدس زده شود؛ نسخه و بند باید از مرجع معتبر و بازبینی متخصص انتخاب شوند.

**معیار پذیرش**
- گزارش قابل بازتولید از ورودی و نسخه موتور باشد.
- مقادیر خارج از دامنه یا داده ناقص، نتیجه تأییدشده تولید نکنند.
- هر نتیجه مهندسی دارای provenance و status باشد.
- نمونه‌های مرجع مستقل توسط مهندس واجد صلاحیت بازبینی شوند.
- خروجی preliminary با تأیید طراحی/ساخت اشتباه نشود.

### P1-06 — ورود قطعات واقعی سازندگان

**فایل‌های درگیر**
- `docs/MANUFACTURER_CAD_IMPORT_REGISTER.md`
- `engineering-app/src/engineering/manufacturerCadValidation.ts`
- `engineering-app/src/engineering/manufacturerEvidence.ts`
- `engineering-app/src/components/cad/EngineeringCatalogPanel.tsx`
- `engineering-app/src/components/cad/CadInterchangePanel.tsx`
- `engineering-app/public/workers/occt-cad-worker.js`
- `engineering-app/tests/manufacturerCadValidation.test.ts`
- `engineering-app/tests/manufacturerReferenceComponents.test.ts`

**وابستگی‌ها**
STEP AP203/AP214/AP242، نقشه رسمی، ابعاد و تلرانس منتشرشده، منبع نسخه‌دار و بازبینی انسانی.

**راه‌حل**
- برای هر قطعه فایل بومی CAD واقعی از سازنده/منبع مجاز دریافت شود.
- مدل واردشده با ابعاد، واحدها، مقطع، pitch و toleranceهای منبع مقایسه شود.
- وضعیت هر قطعه unverified/verified/rejected باشد و verified بدون سند، نسخه و بازبین ممکن نباشد.
- مدل‌های نمونه/پاکتی با مدل تأییدشده سازنده مخلوط نشوند.

**معیار پذیرش**
- فایل STEP واقعی در OCCT باز شود و ساختار اسمبلی/نام قطعه حفظ شود.
- extents، مقطع و ابعاد کلیدی با نقشه منبع در tolerance اعلام‌شده منطبق باشند.
- URL/فایل، revision، تاریخ و reviewer در رکورد قطعه ثبت شود.
- اگر فایل بومی در دسترس نیست، قطعه صریحاً unverified باقی بماند.

### P1-07 — نقشه‌های ساخت و نصب

**فایل‌های درگیر**
- `engineering-app/src/engineering/cadInterchange.ts`
- `engineering-app/src/components/cad/CadInterchangePanel.tsx`
- `engineering-app/public/workers/occt-cad-worker.js`
- `engineering-app/src/engineering/engineeringProjectModel.tsx`

**وابستگی‌ها**
OCCT drawing/section، DXF، STEP، sheet layout، dimension styles، datum/GD&T و مشخصات استاندارد.

**راه‌حل**
- drawing sheet با مقیاس، نما، section/detail، title block، واحد، revision و شناسه پروژه ایجاد شود.
- اندازه‌گذاری، datum و GD&T بر اساس استاندارد منتخب اضافه شود.
- نقشه اسمبلی، نصب و جزئیات قطعه از همان مدل مرکزی تولید شود.
- round-trip و بازشدن خروجی در CAD خارجی آزمون شود.

**معیار پذیرش**
- تغییر پارامتر مدل، نقشه مرتبط را به‌روز کند.
- ابعاد، مقیاس، واحد و revision در نقشه صحیح باشند.
- خروجی در حداقل یک ابزار CAD مستقل باز شود و ابعاد کلیدی حفظ شوند.
- فایل خروجی با برچسب NOT FOR CONSTRUCTION باقی بماند تا تأیید مهندسی/حقوقی و فرآیند کنترل سند کامل شود.

### P1-08 — میزبانی اختصاصی OCCT و IFC runtime

**فایل‌های درگیر**
- `engineering-app/public/workers/occt-cad-worker.js`
- `engineering-app/public/workers/ifc-import-worker.js`
- `engineering-app/src/engineering/occtRuntime.ts`
- `docs/OCCT_ASSET_SELF_HOSTING.md`
- `engineering-app/package.json`

**وابستگی‌ها**
نسخه سازگار occt-wasm JS/WASM، web-ifc JS/WASM، hosting static، cache headers و integrity hashes.

**راه‌حل**
- نسخه‌های دقیق glue JS و WASM به‌صورت دارایی‌های versioned تحت کنترل مخزن/میزبانی IlianaLift نگهداری شوند.
- URLهای CDN عمومی از runtime تولید حذف شوند.
- نسخه JS و WASM با هم pin و checksum آن‌ها ثبت شود.
- cache و rollback برای assetها تعریف شود.

**معیار پذیرش**
- CAD و IFC بدون درخواست به jsDelivr یا CDN شخص ثالث اجرا شوند.
- نسخه JS/WASM در manifest و گزارش خطا قابل تشخیص باشد.
- فایل‌های asset از origin مورد تأیید و با MIME/CORS درست دریافت شوند.
- تست OCCT smoke و IFC import در مرورگر موفق باشد.

### P1-09 — ذخیره‌سازی هندسه و نسخه‌ها

**فایل‌های درگیر**
- `cloudflare/worker/src/engineering-project-store.js`
- `cloudflare/worker/src/engineering-project-store.test.js`
- `cloudflare/worker/migrations/0002_versioned_projects.sql`
- `cloudflare/worker/migrations/0003_engineering_project_snapshots.sql`
- `engineering-app/src/lib/useEngineeringCloudPersistence.ts`
- `engineering-app/src/lib/engineeringProjects.ts`
- `docs/PROJECT_DATA_MODEL.md`

**وابستگی‌ها**
D1، snapshot revision، chunk integrity، SHA-256، optimistic concurrency و در صورت نیاز R2.

**راه‌حل**
- سقف فعلی سند و اندازه chunk در تست بار و مدل‌های واقعی اندازه‌گیری شود.
- metadata، مالکیت، revision و وضعیت در D1 باقی بماند.
- فایل‌های بزرگ B-rep/mesh/archive در صورت عبور از سقف/هزینه مناسب، به R2 منتقل شوند و D1 فقط object key، checksum، size، content type و revision را نگه دارد.
- upload/download دارای authorization، size limit، checksum، cleanup و lifecycle policy باشد.

**معیار پذیرش**
- ذخیره و بازیابی snapshot بزرگ بدون corruption و بدون overwrite هم‌زمان انجام شود.
- checksum کل و chunkها بررسی شود.
- کاربر نتواند object متعلق به حساب دیگر را بخواند.
- شکست upload باعث revision نیمه‌کاره یا orphan غیرقابل پاک‌سازی نشود.
- آستانه انتقال به R2 بر اساس اندازه واقعی فایل و محدودیت جاری D1 تعیین شود، نه حدس.

یادداشت فنی: در مستند رسمی Cloudflare، سقف ردیف/string/BLOB در D1 برابر 2,000,000 بایت ذکر شده و محدودیت اندازه کل دیتابیس به طرح حساب وابسته است؛ Free برابر 500 MB و Paid برابر 10 GB در صفحه Limits درج شده است. chunkهای 24 KiB که در README Worker ثبت شده‌اند از سقف هر ردیف کوچک‌ترند؛ سقف کل snapshot پنج MiB یک محدودیت برنامه است، نه سقف تک‌ردیف D1. R2 برای objectهای بزرگ مناسب‌تر است. منابع: https://developers.cloudflare.com/d1/platform/limits/ و https://developers.cloudflare.com/r2/platform/limits/

---

## ۴. کارهای P2 — کیفیت، نگهداری و تجربه کاربری

### P2-01 — حذف تکرارهای ساختاری پس از تحلیل import graph

**فایل‌های درگیر**
- `engineering-app/src/engineering/`
- `engineering-app/src/helpers/`
- `engineering-app/src/components/helpers/`
- `engineering-app/src/lib/flootLiftCadCore.ts`
- `engineering-app/src/lib/flootLiftDesignEngine.ts`
- `engineering-app/src/components/helpers/*`

**وابستگی‌ها**
TypeScript path aliases، import graph، تست‌ها و public exportها.

**راه‌حل**
- برای هر دامنه یک منبع canonical تعیین شود؛ برای هسته مهندسی `src/engineering/` مرجع باشد.
- facadeهای `src/lib/flootLift*` فقط تا زمانی بمانند که import مصرف‌کننده دارند؛ سپس با مهاجرت importها حذف شوند.
- `src/helpers/` و `src/components/helpers/` فقط پس از بررسی import graph و تشخیص فایل‌های متفاوت ادغام شوند.
- هیچ فایل صرفاً به دلیل نام مشابه حذف نشود.

**معیار پذیرش**
- یک implementation برای هر engine/model وجود داشته باشد.
- جست‌وجوی import بدون ارجاع به مسیر قدیمی باشد.
- TypeScript، lint و تست‌ها پس از refactor موفق باشند.
- هیچ public export یا قابلیت runtime از دست نرود.

### P2-02 — تکمیل فارسی/انگلیسی و واکنش‌گرایی

**فایل‌های درگیر**
- `engineering-app/src/i18n/translations.ts`
- `engineering-app/src/i18n/LanguageContext.ts`
- `engineering-app/src/components/SiteHeader.tsx`
- `engineering-app/src/components/SiteFooter.tsx`
- `engineering-app/src/pages/*`
- `engineering-app/src/components/cad/*`

**وابستگی‌ها**
TranslationKeyها، RTL/LTR، فونت‌ها، breakpointها و navigation state.

**راه‌حل**
- همه متن‌های قابل مشاهده، خطاها، validationها، toastها، پنل CAD و فرم‌ها از کلید ترجمه عبور کنند.
- صفحه انگلیسی باید LTR واقعی باشد، نه صرفاً ترجمه متن فارسی.
- مسیرهای ورود، داشبورد، پروژه، CAD و پله‌برقی در viewport موبایل و دسکتاپ بررسی شوند.

**معیار پذیرش**
- هیچ متن کلیدی hard-coded و ترجمه‌نشده در دو زبان باقی نماند.
- فرم‌ها و پیام‌های خطا در هر دو زبان قابل فهم باشند.
- منو، جدول، پنل CAD و ابزارها در عرض موبایل بدون overflow بحرانی کار کنند.
- جهت متن، اعداد، واحدها و ورودی‌های عددی درست نمایش داده شوند.

### P2-03 — پنل مدیریت عملیاتی و حسابرسی

**فایل‌های درگیر**
- `engineering-app/src/lib/profiles.ts`
- `engineering-app/src/pages/DashboardPage.tsx`
- `cloudflare/worker/src/index.js`
- `cloudflare/worker/src/engineering-project-store.js`
- صفحات/کامپوننت‌های جدید admin

**وابستگی‌ها**
P0-02 role model، مشتریان، درخواست‌ها، quoteها، سفارش‌ها، پروژه‌ها، audit log.

**راه‌حل**
پنل مدیر با تب‌های کاربران، مشتریان، درخواست مشاوره، استعلام‌ها، پیش‌فاکتورها، سفارش‌ها، پروژه‌ها و خدمات ساخته شود. همه عملیات مدیریتی باید server-authorized باشند.

**معیار پذیرش**
مدیر بتواند رکوردها را جست‌وجو، فیلتر، مشاهده و تغییر وضعیت دهد؛ هر عملیات در audit log ثبت شود؛ دسترسی مستقیم API برای نقش غیرمجاز رد شود.

---

## ۵. ترتیب اجرای پیشنهادی

1. حل تعارض و بررسی PR20؛ هیچ ادغام اجباری.
2. تکمیل role model و سیاست‌های مالکیت.
3. OTP فرم تماس.
4. مدل و endpointهای گردش‌کار تجاری.
5. تثبیت انتشار Preview/Production و دامنه.
6. Feature Graph→OCCT، Sketch و Persistent Topology.
7. مونتاژ و مکانیزم.
8. محاسبات مهندسی و داده سازندگان.
9. نقشه‌های ساخت/نصب.
10. self-host کردن runtimeهای OCCT/IFC و تصمیم ذخیره‌سازی R2.
11. refactor مسیرهای تکراری و تکمیل زبان/UX.
12. پنل مدیریت کامل و آزمون پذیرش end-to-end.

## ۶. تعریف Done و کنترل انتشار

هیچ مرحله‌ای فقط با «وجود فایل یا کامپوننت» تکمیل محسوب نمی‌شود. هر کار باید:
- تغییرات کد و migration نسخه‌دار داشته باشد؛
- تست واحد و integration مرتبط داشته باشد؛
- تست مجوز و مالکیت داده را بگذراند؛
- مستندات و محدودیت‌های شناخته‌شده را به‌روزرسانی کند؛
- در صورت نیاز با داده/هندسه مرجع واقعی اعتبارسنجی شود؛
- در Preview جداگانه تأیید شود؛
- برای Production نیازمند تأیید صریح مالک باشد.

موفقیت CI به‌تنهایی تأیید مهندسی آسانسور/پله‌برقی، تأیید استاندارد، یا آمادگی تولید را ثابت نمی‌کند.

---

## ۷. دامنه ممیزی و محدودیت شواهد

این گزارش، ممیزی معماری و کد است؛ نه گواهی سلامت نسخه عملیاتی. در این مرحله سورس، مستندات، شاخه‌های GitHub، Pull Requestها و وضعیت Workflowهای GitHub بررسی می‌شوند. موارد زیر هنوز در دامنه تأییدشده نیستند:

- تست میدانی تمام قابلیت‌ها و سناریوهای واقعی کاربر؛
- بررسی زنده حساب، تنظیمات، Secrets، D1/R2 و سرویس‌های مستقر در Cloudflare؛
- اجرای واقعی سایت در مرورگر و بررسی تعاملی همه صفحات/فرم‌ها؛
- تأیید مستقل صحت محاسبات آسانسور و پله‌برقی توسط مهندس واجد صلاحیت و با استاندارد/ویرایش مشخص.

بنابراین موفقیت Workflow یا وجود تست در مخزن، به‌تنهایی اثبات‌کننده صحت عملیاتی، صحت محاسبات مهندسی یا آمادگی تولید نیست.

### Snapshot بررسی GitHub در 2026-12-13

- شاخه مبنا: `main`، commit `529a76c3297ceeec8c029cfec99c178405cb81bb`.
- PR شماره 20 همچنان باز و ادغام‌نشده است؛ head برابر `94e7cca6128403ccf9909f907714afcb716d9a89` و base گزارش‌شده برابر `7403fdf964dc817fe28a82d201e16bc1df76700d` است. مقدار فعلی `mergeable` از API برابر `null` برگشت؛ بنابراین وضعیت تعارض/قابلیت ادغام را نباید قطعی اعلام کرد و باید diff و وضعیت تازه PR بررسی شود.
- چهار Workflow اصلی روی commit فعلی main در آخرین snapshot با نتیجه success ثبت شده‌اند: IlianaLift CI، Project core quality، OCCT WebAssembly integration و OCCT exact contact smoke test. این نتایج فقط به همان commit و اجرای Workflow مربوط‌اند و جایگزین آزمون میدانی یا پذیرش مهندسی نیستند.
- مسیرهای آرشیوی `floot-app/` و `engineering-app/supabase/` پس از ممیزی از درخت `main` حذف شدند. migrationها اجرا نشده‌اند و سورس فعال به آن‌ها وابستگی ندارد. مستندات تعیین تکلیف برای سابقه حفظ شده‌اند.

### محدودیت اجرای این مرحله

برای رعایت محدودیت سهمیه، در این مرحله هیچ Build، تست محلی، تست مرورگر، Deploy یا تغییر در حساب زنده Cloudflare اجرا نمی‌شود. فقط بررسی خواندنی GitHub و به‌روزرسانی مستندات ممیزی مجاز است. اجرای تست یا انتشار باید در مرحله‌ای جداگانه و با اجازه مالک انجام شود.


## ۱۰. Snapshot اجرایی پس از اصلاحات — 2026-12-13

**Commit مبنا:** `41d42af3d0a250ec316e9aa28b64a77258ec4381`

### نتیجه اقدامات

- آرشیوهای `floot-app/` و `engineering-app/supabase/` پس از inventory و جست‌وجوی وابستگی‌های runtime از `main` حذف شدند. فایل‌های فعال OCCT/IFC و مستندات تاریخی حفظ شده‌اند.
- P0 نقش‌ها: مدل customer/partner/admin، کنترل سمت Worker، جلوگیری از تغییر نقش حساب مدیر جاری، و رابط مدیریت نقش‌ها در Dashboard ثبت شده‌اند.
- P0 OTP و مشاوره: ارسال/تأیید OTP، ticket کوتاه‌عمر یک‌بارمصرف و متصل به شماره، ثبت درخواست مشاوره در D1 و صف مدیریت درخواست‌ها در Dashboard ثبت شده‌اند.
- P0 تجارت: API و رابط Dashboard برای استعلام قیمت، صدور نسخه‌دار پیش‌فاکتور، پذیرش/رد پیش‌فاکتور، سفارش و درخواست/مدیریت خدمات پس از فروش اضافه شده‌اند.
- گزارش معماری و فاصله با Lift Designer در `docs/LIFT_DESIGNER_GAP_ANALYSIS.md` ثبت شده است.

### وضعیت اعتبارسنجی

چهار Workflow روی commit مبنا موفق شدند:

- `IlianaLift CI`
- `IlianaLift project core quality`
- `OCCT WebAssembly integration`
- `OCCT exact contact smoke test`

این نتایج قبولی مراحل مشخص CI را نشان می‌دهند؛ آزمون میدانی، ارسال واقعی SMS، صحت محاسبات مهندسی، تأیید ساخت/نصب و عملکرد Production را ثابت نمی‌کنند.

### کارهای هنوز باز

1. **PR #20:** باز و ادغام‌نشده؛ ۴۷ commit جلوتر و ۳۹ commit عقب‌تر از `main`، mergeability نامشخص. فقط پس از مقایسه و port انتخابی تغییرات ارزشمند بررسی شود؛ merge کامل توصیه نمی‌شود.
2. **اعمال D1 migrations:** migrationهای `0004` تا `0007` فقط در Git هستند و هنوز روی D1 اعمال نشده‌اند.
3. **Secrets و OTP واقعی:** تنظیم `OTP_SECRET`، نام کاربری/رمز MeliPayamak و `MELI_BODY_ID` در Cloudflare و آزمون SMS واقعی انجام نشده است.
4. **Bootstrap مدیر:** secret/فرآیند امن ایجاد اولین مدیر هنوز در محیط مقصد تنظیم و اجرا نشده است.
5. **انتشار:** Worker، D1 migrations و Frontend در این مرحله Deploy نشده‌اند؛ DNS/TLS و دامنه عمومی با این ممیزی تأیید نشده‌اند.
6. **شعبه main:** هنوز محافظت GitHub برای `main` اعمال نشده است. راهنمای دقیق در `docs/MAIN_BRANCH_PROTECTION.md` قرار دارد؛ تنظیم آن نیازمند دسترسی مالک مخزن در GitHub Settings است.
7. **همکاران:** واگذاری پروژه به partner و مجوزهای محدود به پروژه هنوز تکمیل نشده‌اند.
8. **تجارت:** سیاست حقوقی پیش‌فاکتور، rounding و مالیات، بازبینی قیمت‌ها، retention و آزمون end-to-end واقعی قبل از استفاده عمومی لازم است.

**محدودیت اجرا:** هیچ migration روی D1، تغییر Secret، تغییر DNS، Deploy یا آزمون SMS واقعی انجام نشده است. تغییرات فعلی در GitHub ثبت شده‌اند و اجرای خودکار CI به‌دنبال Push انجام شده است.


## ۱۱. Snapshot راستی‌آزمایی مجدد — 2026-12-13 (پس از تثبیت آرشیوها)

**Commit مبنای این بررسی:** `419f34b8c4e9d8bf31670eaee4204959c5e4dcb8`

### وضعیت main و آرشیوها
- `main` شاخه پیش‌فرض و روی commit بالا قرار دارد.
- درخت‌های `floot-app/` و `engineering-app/supabase/` در main وجود ندارند؛ اسناد ممیزی و فایل‌های فعال CAD/OCCT/IFC باقی مانده‌اند.
- وضعیت Branch API نشان می‌دهد `main` هنوز protected نیست. اتصال GitHub فعلی اجازه خواندن جزئیات protection را نمی‌دهد؛ فعال‌سازی Ruleset/Branch protection باید از تنظیمات مالک مخزن انجام شود.

### PR شماره ۲۰ — نتیجه مقایسه تازه
- PR همچنان Open و Unmerged است؛ head برابر `94e7cca6128403ccf9909f907714afcb716d9a89` است.
- PR نسبت به main دارای ۴۷ commit جلوتر و ۴۵ commit عقب‌تر است؛ وضعیت مقایسه `diverged` و `mergeable_state=dirty` گزارش شده است.
- تغییرات مستقیم PR شامل ۱۴ فایل و عمدتاً بهبودهای Sketch solver، آزمون زنجیره‌های واقعی OCCT، Feature Graph → OCCT worker و اعتبارسنجی envelope قطعات سازنده است.
- بخشی از زیرساخت QR/SVD و آزمون‌های پایه از قبل در main وجود دارد؛ بنابراین ادغام کامل PR باعث ورود تاریخچه واگرا و احتمال تکرار/تعارض می‌شود. Merge مستقیم یا force merge انجام نشود.
- مسیر امن: port انتخابی تغییرات مفید روی شاخه‌ای تازه از آخرین main، بازبینی diff نهایی و CI همان PR؛ سپس تصمیم مستقل درباره ادغام. PR فعلی تا پایان این تطبیق باز بماند.

### P0 — وضعیت کد در برابر آمادگی عملیاتی
- **RBAC:** مدل customer/partner/admin، کنترل Worker و endpoint مدیریت نقش‌ها در سورس main وجود دارند.
- **OTP و مشاوره:** endpointهای POST برای `/send-otp` و `/verify-otp`، challenge یک‌بارمصرف، محدودیت ارسال/تلاش و ثبت درخواست مشاوره در سورس موجودند.
- **تجارت:** API و رابط Dashboard برای استعلام قیمت، پیش‌فاکتور نسخه‌دار، سفارش و خدمات پس از فروش ثبت شده‌اند.
- **محدودیت مهم:** migrationهای D1 نسخه‌های 0004 تا 0007 هنوز فقط در Git هستند؛ تنظیم secretهای SMS و OTP، bootstrap مدیر و Deploy اثبات نشده‌اند. بنابراین این موارد «پیاده‌سازی‌شده در سورس» هستند، نه «فعال و آماده استفاده در Production».
- **همکاران:** واگذاری پروژه و مجوزهای محدود به هر پروژه هنوز کامل نیست؛ صرف وجود role=partner به‌معنای تکمیل workflow همکار نیست.

### CAD و OCCT — جمع‌بندی معماری
- هسته Sketch در main از finite-difference Jacobian، حل QR با pivoting و رتبه‌سنجی one-sided Jacobi SVD استفاده می‌کند؛ این بهبود عددی مهم است اما Jacobian تحلیلی نیست.
- Feature executor از Worker واقعی OCCT برای چند نوع عملیات B-rep استفاده می‌کند و topology reconciliation را فراخوانی می‌کند؛ با این حال، replay تمام Featureهای تولیدی و lineage پایدار همه عملیات هنوز نیازمند پوشش مستقل است.
- solver مونتاژ در بخش دیگری از کد هنوز از معادلات نرمال و حل خطی جداگانه استفاده می‌کند؛ نباید بلوغ solver Sketch را به solver مونتاژ تعمیم داد.
- پذیرش قطعات سازنده هنوز در حد ثبت منبع/ابعاد و envelope check است؛ واردسازی STEP واقعیِ تأییدشده، مقایسه هندسی دقیق نقشه/مدل، تلرانس‌های مستند و اعتبارسنجی بارهای مهندسی باز هستند.
- اولویت فنی بعدی: port انتخابی PR #20، سپس آزمون import واقعی STEP و اتصال Feature Graph به recompute تولیدی؛ بعد از آن تکمیل constraints/DOF مونتاژ، نقشه‌های 2D/GD&T و محاسبات مبتنی بر استاندارد.

### Workflowهای GitHub
چهار Workflow روی commit بالا با event از نوع push و نتیجه success ثبت شده‌اند. این نتایج فقط همان اجراها را پوشش می‌دهند و جایگزین اجرای migration روی D1، SMS واقعی، Deploy، آزمون میدانی یا تأیید مهندسی نیستند.


## ۱۲. ممیزی زنده Cloudflare و وضعیت واقعی Production — 2026-12-14

- حساب Cloudflare متصل، Worker `ilianalift-api` و D1 متصل به آن به‌صورت read-only بررسی شدند.
- D1 Production با نام `ilianalift-app` فقط جدول‌های `users`, `sessions`, `elevator_projects`, `auth_attempts` را دارد؛ شمار ردیف هر چهار جدول در لحظه ممیزی صفر بود.
- جدول `d1_migrations` در Production وجود ندارد. ستون‌های `users.role`, `elevator_projects.schema_version`, `elevator_projects.revision` و جداول Snapshot، OTP، Consultation و Commercial نیز وجود ندارند.
- D1 Preview دارای جدول‌های Snapshot و ledger با نسخه‌های 0001 تا 0003 است؛ migrationهای 0004 تا 0007 در Preview هم در این ممیزی دیده نشدند.
- Worker Production دارای deployment فعال مورخ 2026-12-11 است؛ آخرین سورس main بعد از آن به‌روزرسانی شده و انتشار آن اثبات نشده است.
- Zone دامنه `ilianalift.ir` فعال است، اما فهرست DNS recordهای ذخیره‌شده خالی برگشت. Worker فقط روی hostname مربوط به workers.dev مشاهده شد؛ custom domain و route اختصاصی دیده نشد.
- راهنمای دقیق و ترتیب کنترل‌شده migration، backup، secrets، bootstrap مدیر، انتشار و آزمون پذیرش در `docs/PRODUCTION_DEPLOYMENT_READINESS.md` ثبت شده است.

**محدودیت اجرا:** این بررسی فقط خواندنی بود. هیچ D1 migration، SQL write، تغییر secret، deploy، تغییر DNS یا SMS واقعی انجام نشد. Production تا انجام مراحل راهنمای بالا آماده بهره‌برداری کامل نیست.


## ۱۳. CAD Stage 5 selective port — 2026-12-14 (PR #22)

تغییرات زیر روی شاخه ادغام موقت و مبتنی بر main پیاده شده‌اند؛ تا پایان CI و بازبینی، هنوز وارد main نشده‌اند:

- Sketch: طول تحلیلی قوس/دایره/بیضی، تقریب تطبیقی Spline، قیود دقیق‌تر مماس خط-دایره و دایره-دایره، و قید point-on-curve اضافه شده‌اند.
- Sketch regression: مجموعه آزمون‌های توسعه‌یافته PR #20 برای این قیود و اندازه‌های محرک منتقل شده است.
- Assembly: حل گام عددی از ساخت ماتریس نرمال (J^T J) به حل least-squares با QR pivoted و damping تغییر کرده است؛ هدف کاهش حساسیت عددی در نزدیکی toggle/singularity است. این تغییر هنوز باید CI و تست‌های چهارمیله‌ای/چندحلقه‌ای را بگذراند.
- OCCT: سناریوهای زنجیره‌ای Loft→Fillet، تغییر پارامتر→Fillet، Fillet→Boolean، Loft→Fillet→Boolean و Boolean→Shell به آزمون integration اضافه شده‌اند.
- Feature Graph: fixture مرورگر، اجرای زنجیره وابسته را از مسیر executor واقعی OCCT بررسی می‌کند.
- Persistent topology: تطبیق lineage اکنون نوع source را نیز در تصمیم حفظ شناسه unchanged/modified بررسی می‌کند تا face/edge/vertex با شناسه نوع متفاوت اشتباه گرفته نشوند.
- اعتبارسنجی ابعاد سازنده در یک ماژول مستقل و آزمون‌پذیر اضافه شده است؛ هنوز به فرم import STEP متصل نیست و تا زمان دریافت ابعاد/تلرانس مستند از نقشه سازنده، نباید نتیجه آن تأیید قطعه تلقی شود.

**اعتبارسنجی:** این شاخه هنوز CI مستقل خود را نگذرانده است. هیچ نتیجه آزمون موفقی برای این تغییرات گزارش نمی‌شود تا GitHub وضعیت Workflowهای PR #22 را نهایی کند.
