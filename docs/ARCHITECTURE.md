# IlianaLift — Architecture Baseline

**آخرین بازبینی مستندات:** 2027-01-02  
**وضعیت:** baseline بر اساس سورس GitHub و پیکربندی Worker؛ بعضی جزئیات Production هنوز نیازمند تأیید زنده‌اند.


> **به‌روزرسانی ممیزی 2027-01-02:** این سند از baseline دسامبر به‌روزرسانی شده است. وضعیت فعلی شاخه‌ها، CI و گیت‌های CAD در `docs/PROJECT_REPOSITORY_AUDIT_2027-01-02.md` ثبت شده است. آخرین CI تأییدشده: commit `8afacb7af13b078d360b5ae5e4bb5e7931afa8a5`؛ این موفقیت، آزمون runtime یا تأیید مهندسی نیست.

## 1. منبع حقیقت
- مخزن: `emanshahbaz405-gif/IlianaLift`
- شاخه اصلی: `main`
- برنامه React: `engineering-app/`
- Worker: `cloudflare/worker/`
- پایگاه داده: Cloudflare D1 با binding برابر `DB`
- سورس Floot پس از ممیزی از `main` حذف شده است؛ تاریخچه انتقال فقط در مستندات `docs/LEGACY_*` نگهداری می‌شود.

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

### تفکیک محیط‌ها
- Local frontend: `engineering-app/.env.example` → `http://127.0.0.1:8787`؛ Worker باید با Wrangler در حالت local اجرا شود تا D1 محلی به‌کار رود.
- Preview API: `ilianalift-api-preview` → `ilianalift-preview`؛ پیکربندی مستقل در `cloudflare/worker/wrangler.preview.jsonc` و env نمونه frontend در `engineering-app/.env.preview.example`.
- Production API: `ilianalift-api` → `ilianalift-app`؛ پیکربندی در `cloudflare/worker/wrangler.jsonc`.
- Preview frontend میزبانی نشده و workflow CI هیچ Worker یا frontendی را deploy نمی‌کند. دامنه و DNS عمومی frontend در این ممیزی تأیید نشده‌اند.

## 3. برنامه Frontend

`engineering-app/` شامل رابط React/TypeScript، احراز هویت، داشبورد پروژه، طراح آسانسور، کاتالوگ، محاسبات و ابزارهای CAD است. `src/lib/api.ts` مقدار `VITE_API_BASE_URL` را می‌خواند و مقدار پیش‌فرض آن Worker موقت workers.dev است.

فایل‌های سایت استاتیک قبلی در ریشه، `en/` و `assets/` حفظ شده‌اند. وجود این فایل‌ها به معنی اتصال آن‌ها به برنامه React یا انتشار دامنه نیست.

## 4. Backend و داده

Worker ورودی `cloudflare/worker/src/index.js` دارد و با `wrangler.jsonc` به D1 متصل می‌شود:
- Worker: `ilianalift-api`
- D1: `ilianalift-app`
- Binding: `DB`
- Database ID: `c0da12db-bd1b-4450-bd76-744b188b891c`

Migrationهای مخزن schema مربوط به `users`، `sessions`، `elevator_projects`، `auth_attempts`، درخواست همکار، audit log، تخصیص پروژه و `engineering_project_snapshots` را تعریف می‌کنند. شمار رکورد و وضعیت migration باید برای هر محیط به‌صورت زنده بررسی شود؛ snapshot تاریخی دسامبر 2026 مبنای ادعای وضعیت کنونی D1 نیست.

### API موجود در سورس
- ثبت‌نام/ورود/خروج، نشست، Google OAuth و endpointهای OTP تلفن
- نقش‌های customer/partner/admin، وضعیت تأیید همکار و مسیرهای owner-only
- CRUD پروژه تجاری و engineering project snapshots با revision/version history
- مشاوره، پیام عمومی/پشتیبانی، کاتالوگ قیمت، quote request، price inquiry، quotation، order و after-sales
- تخصیص پروژه به همکار و سطح دسترسی view/edit؛ برای engineering projects مسیر تخصیص مستقل نیز وجود دارد.

### شکاف‌های عملیاتی Backend
- وجود route در سورس به معنی فعال بودن SMS/email provider یا اجرای migration در Preview/Production نیست.
- آزمون end-to-end تمام نقش‌ها و تمام routeهای محافظت‌شده روی D1 محیط هدف باید تکمیل شود.
- باید مالکیت پروژه، دسترسی partner، حذف/لغو تخصیص، audit log، optimistic revision و بازیابی snapshot در سناریوهای هم‌زمان بررسی شوند.
- سلامت Production، DNS، frontend hosting و ارسال واقعی ایمیل/پیامک در این ممیزی از روی سورس اثبات نشده‌اند.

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
- پوشه‌های `floot-app/` و `engineering-app/supabase/` پس از ثبت inventory و تاریخچه انتقال از `main` حذف شده‌اند. هیچ runtime یا migration قدیمی Floot/Supabase در معماری فعال وجود ندارد؛ Cloudflare Worker و D1 مرجع Backend هستند.
- حذف پوشه‌های تاریخی فقط پس از inventory، نگاشت قابلیت‌ها و تأیید مالک انجام شود.

## 7. نقش‌ها و گردش‌کار
مدل نقش‌های customer، partner و admin، وضعیت درخواست همکار، owner-only actions، تخصیص پروژه و audit log در سورس Worker وجود دارند. گردش‌کارهای مشاوره، استعلام قیمت، quotation، سفارش و خدمات پس از فروش نیز routeهای پیاده‌سازی‌شده دارند. باقی‌مانده اصلی، اثبات end-to-end و پایداری عملیاتی این مسیرها روی محیط هدف، فعال بودن providerها و تأیید اعمال migrationهاست.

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
