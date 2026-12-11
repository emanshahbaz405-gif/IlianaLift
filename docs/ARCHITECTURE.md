# IlianaLift — Architecture Baseline

**آخرین بازبینی مستندات:** 2026-12-11  
**وضعیت:** baseline بر اساس سورس GitHub و پیکربندی Worker؛ بعضی جزئیات Production هنوز نیازمند تأیید زنده‌اند.

## 1. منبع حقیقت
- مخزن: `emanshahbaz405-gif/IlianaLift`
- شاخه اصلی: `main`
- برنامه React: `engineering-app/`
- Worker: `cloudflare/worker/`
- پایگاه داده: Cloudflare D1 با binding برابر `DB`
- `floot-app/`: snapshot تاریخی/مرجع مقایسه قابلیت‌ها، نه برنامه فعال متصل به Worker در معماری فعلی.

GitHub منبع حقیقت کد و مستندات است. تغییرات عادی باید در همین مخزن ثبت شوند. استفاده از Floot فقط برای بررسی یا عملیات مشخصی که واقعاً به runtime آن نیاز دارد مجاز است؛ Floot منبع توسعه روزمره یا Backend منتخب فعلی نیست.

## 2. نمای کلی معماری

```text
Browser
  |
  v
engineering-app (React + TypeScript + Vite)
  |-- Auth / Projects API (credentials: include)
  |-- CAD UI / Three.js viewport
  |-- OCCT Web Worker
  |
  v
Cloudflare Worker: ilianalift-api
  |
  v
Cloudflare D1: ilianalift-app
```

این دیاگرام اتصال‌های ثبت‌شده در سورس را نشان می‌دهد. استقرار نهایی سایت، custom domain، DNS و وضعیت کامل runtime باید جداگانه از داشبورد و درخواست واقعی تأیید شوند.

## 3. برنامه Frontend

`engineering-app/` شامل رابط React/TypeScript، احراز هویت، داشبورد پروژه، طراح آسانسور، کاتالوگ، محاسبات و ابزارهای CAD است. `src/lib/api.ts` مقدار `VITE_API_BASE_URL` را می‌خواند و مقدار پیش‌فرض آن Worker موقت workers.dev است.

فایل‌های سایت استاتیک قبلی در ریشه، `en/` و `assets/` حفظ شده‌اند. وجود این فایل‌ها به معنی اتصال آن‌ها به برنامه React یا انتشار دامنه نیست.

## 4. Backend و داده

Worker ورودی `cloudflare/worker/src/index.js` دارد و با `wrangler.jsonc` به D1 متصل می‌شود:
- Worker: `ilianalift-api`
- D1: `ilianalift-app`
- Binding: `DB`
- Database ID: `c0da12db-bd1b-4450-bd76-744b188b891c`

جداول مشاهده‌شده: `users`، `sessions`، `elevator_projects` و `auth_attempts`. شمارش زنده ۲۰۲۶-۱۲-۱۱ نشان داد هر چهار جدول خالی بودند؛ بنابراین هنوز هیچ حساب یا پروژه عملیاتی در این پایگاه داده ثبت نشده بود.

### API موجود در سورس
- ثبت‌نام، ورود، خروج و دریافت نشست جاری با ایمیل/رمز
- CRUD پروژه‌های کاربر واردشده
- فهرست کاربران برای مدیر

### شکاف‌های فعلی Backend
- مدل نقش فعلی فقط `is_admin` است؛ نقش‌های مستقل customer/partner/admin هنوز پیاده نشده‌اند.
- تغییر نقش، bootstrap امن مدیر، دعوت همکار و audit trail وجود ندارد.
- تأیید ایمیل/موبایل، OTP، بازیابی رمز و گردش‌کارهای تجاری در endpointهای بررسی‌شده وجود ندارند.
- مدیر هنوز endpoint عمومی/سازمانی برای مدیریت همه پروژه‌ها ندارد.
- فرم‌های مشاوره، استعلام، سفارش، quotation و خدمات پس از فروش به API متصل نشده‌اند.

هر endpoint محافظت‌شده باید هویت و مجوز را سمت Worker بررسی کند. کنترل مسیر در React صرفاً UX است و مرز امنیتی محسوب نمی‌شود.

## 5. CAD و مدل مهندسی

مسیرهای اصلی:
- `engineering-app/src/engineering/engineeringProjectModel.tsx`: مدل مرکزی پروژه
- `engineering-app/src/engineering/cadKernel.ts`: ابزارهای هندسی/حل‌گر سفارشی
- `engineering-app/src/engineering/cadFeatureGraph.ts`: گراف عملیات و وابستگی‌ها
- `engineering-app/src/engineering/occtFeatureExecutor.ts`: اتصال Featureها به Worker
- `engineering-app/src/engineering/persistentTopology.ts`: نگاشت lineage و نام‌های توپولوژیک
- `engineering-app/public/workers/occt-cad-worker.js`: Worker مبتنی بر `occt-wasm@5.27.0`

Worker مسیرهایی برای ساخت حجم از Sketch، Primitive، Hole، Loft، Sweep، Boolean، Fillet/Chamfer، Shell، Pattern، Offset، Transform، بررسی B-rep، بررسی تداخل، ورود/خروج STEP/BREP/STL، واردکردن XCAF/STEP، خروجی اسمبلی GLB و نقشه SVG دارد.

این‌ها قابلیت‌های قابل مشاهده در سورس هستند؛ کیفیت صنعتی، پایداری تمام حالات هندسی، پوشش کامل solver و اعتبار نتایج هنوز با آزمون مرجع اثبات نشده‌اند. Worker در حال حاضر JS glue و WASM را از CDN عمومی jsDelivr بارگیری می‌کند؛ self-hosting کامل انجام نشده است.

## 6. Floot و Supabase قدیمی
- `floot-app/` snapshot سورس Floot است و برای ممیزی/استخراج قابلیت‌های فاقد معادل نگهداری می‌شود. نباید به‌عنوان برنامه فعال یا Backend فعلی معرفی شود.
- `engineering-app/supabase/` شامل آثار migration قدیمی است. این فایل‌ها اجرا نشده‌اند و به D1 قابل اعمال نیستند. هیچ پروژه Supabase دیگری برای IlianaLift متصل یا استفاده نشود.
- حذف پوشه‌های تاریخی فقط پس از inventory، نگاشت قابلیت‌ها و تأیید مالک انجام شود.

## 7. نقش‌ها و گردش‌کار هدف
هدف محصول سه نقش customer، partner و admin است؛ این هدف هنوز با وضعیت فعلی Worker یکسان نیست. قبل از فعال‌سازی باید schema نقش‌ها، قواعد تخصیص پروژه، مجوز سطح رکورد، دعوت/تأیید همکار، bootstrap مدیر و audit log طراحی و در سمت سرور اعمال شوند.

گردش‌کارهای تجاری هدف شامل مشاوره، استعلام قیمت، quotation، سفارش، پروژه و خدمات پس از فروش است؛ در حال حاضر این‌ها در API Worker بررسی‌شده وجود ندارند.

## 8. امنیت و ایمنی مهندسی
- secrets، tokenها، sessionها و داده شخصی در Git ثبت نشوند.
- cookie/CORS/origin و سیاست same-site با دامنه واقعی و مسیر استقرار تطبیق داده شوند.
- هر تغییر schema از migration نسخه‌دار و قابل بازگشت استفاده کند.
- محاسبات، استاندارد و نسخه آن، واحدها، فرض‌ها، ورودی‌ها، عدم‌قطعیت و نسخه موتور را ثبت کنند.
- خروجی CAD/محاسبات تا زمان بازبینی مهندس واجد صلاحیت، نقشه ساخت یا تأییدیه انطباق نیست.

## 9. قواعد اعتبارسنجی و انتشار
- Commit موفق به معنی اجرای موفق برنامه نیست.
- CI موفق، فقط مراحل مشخص‌شده در همان workflow را اثبات می‌کند؛ نه آزمون میدانی، مرورگر موبایل یا اعتبارسنجی هندسی کامل.
- اجرای تست/Build محلی، تغییر DNS و انتشار Production باید مطابق مجوز فعلی مالک انجام شود.
- هر ادعای عملیاتی باید به شواهد runtime زمان‌مند متکی باشد.


## 10. تصمیم معماری مرحله ۱

### Frontend منتخب

برنامه اصلی محصول `engineering-app/` است: React + TypeScript + Vite. دلیل انتخاب، وجود صفحات محصول، AuthProvider، داشبورد پروژه، مدل مهندسی، رابط CAD و اتصال کدنویسی‌شده به API فعال است. سایت استاتیک ریشه، `en/` و `assets/` محتوای legacy هستند و نباید به‌صورت برنامه دوم توسعه داده شوند. `floot-app/` فقط snapshot مرجع است.

### قرارداد اتصال API

- Base URL از `VITE_API_BASE_URL` خوانده می‌شود؛ در نبود آن کد فعلی به Worker موقت `workers.dev` fallback می‌کند.
- درخواست‌های احراز هویت و پروژه باید با `credentials: include` ارسال شوند تا cookie نشست همراه درخواست باشد.
- مسیرهای احراز هویت: `POST /api/auth/signup`، `POST /api/auth/login`، `POST /api/auth/logout` و `GET /api/auth/me`.
- مسیرهای پروژه: `GET/POST /api/projects`، `GET/PUT/DELETE /api/projects/:id`.
- مدیریت کاربران: `GET /api/admin/users`؛ مجوز مدیر باید در Worker بررسی شود.
- API و UI فعلی هنوز قرارداد نسخه‌دار عمومی برای مدل آسانسور/پله‌برقی ندارند؛ این کار در مرحله ۲ انجام می‌شود.

### تفکیک محیط‌ها

- Local frontend باید با `VITE_API_BASE_URL=http://127.0.0.1:8787` به Worker محلی متصل شود؛ فایل `engineering-app/.env.example` فقط نمونه غیرمحرمانه است.
- Local D1 و migrationهای آن باید از production جدا باشند. هرگونه seed باید داده ساختگی باشد.
- Backend preview مستقل با Worker `ilianalift-api-preview` و D1 `ilianalift-preview` در jurisdiction اتحادیه اروپا provision شده است. این D1 از schema baseline خالی ساخته شده و هیچ داده production کپی نشده است. Worker روی `ilianalift-api-preview.ilia-ghasemipor.workers.dev` فعال است.
- Frontend preview هنوز میزبانی نشده است؛ `engineering-app/.env.preview.example` برای اتصال اجرای محلی به API preview فراهم شده است. CORS فعلاً localhost را می‌پذیرد.
- CI فقط quality gate است و deployment preview خودکار انجام نمی‌دهد. پیکربندی مستقل `cloudflare/worker/wrangler.preview.jsonc` مسیر استقرار بعدی Worker preview را مشخص می‌کند.
- Production فعلی: Worker `ilianalift-api` و D1 `ilianalift-app`. CI حق deploy یا تغییر منابع production ندارد.

### Supabase و Floot

کد Auth و project persistence در React از `api.ts` و Cloudflare Worker استفاده می‌کند. آثار `engineering-app/supabase/` و `floot-app/` تاریخی هستند؛ نه اتصال فعال و نه منبع مهاجرت خودکار. در این مرحله هیچ‌کدام حذف یا اجرا نمی‌شوند.

### وضعیت CI

CI باید فقط برنامه منتخب `engineering-app/` را نصب، lint، typecheck، test و build کند. تست‌های داخل `floot-app/` به‌عنوان تست برنامه فعال قابل اتکا نیستند. تست اولیه مرحله ۱ تنها قرارداد ساخت URL API را پوشش می‌دهد و جایگزین integration/e2e یا آزمون CAD نیست.
