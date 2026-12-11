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

## 5. مدل دامنه و ذخیره‌سازی پروژه

- قرارداد نسخه‌دار پروژه در `docs/PROJECT_DATA_MODEL.md` ثبت شده است.
- API نسخهٔ `schemaVersion: 1` را با `equipmentType`، `category`، واحدهای پایه و `parameters` ارائه می‌کند؛ فیلدهای قدیمی `category` و `specs` برای سازگاری حفظ شده‌اند.
- D1 برای هر پروژه `schema_version` و `revision` دارد. به‌روزرسانی با `expectedRevision` از overwrite خاموش تغییرات هم‌زمان جلوگیری می‌کند.
- API پروژه‌ها باید در تمام queryهای خواندن/ویرایش/حذف `user_id` را به کاربر احراز هویت‌شده محدود کند؛ تست Worker این مرز را پوشش می‌دهد.
- Designer پیش‌نویس محلی نسخه‌دار را برای بازیابی پس از خطای شبکه نگه می‌دارد. این پیش‌نویس device-local است و جایگزین ذخیره‌سازی سرور یا backup نیست.
- مدل CAD داخلی `EngineeringProjectModel` فعلاً schemaVersion 2 جداگانه دارد و در سند D1 نسخه 1 ذخیره نمی‌شود؛ persistence کامل Feature Graph، B-rep، mesh و assembly هنوز باز است.
- migrationهای مرحلهٔ دوم فقط در D1 آزمایشی اعمال می‌شوند؛ هیچ migration روی Production اجرا نشده است.

## 6. CAD و مدل مهندسی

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
