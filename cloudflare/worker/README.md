# IlianaLift Cloudflare API

این Worker، Backend ثبت‌شده در سورس فعلی IlianaLift است.

## منابع
- Worker: `ilianalift-api`
- آدرس موقت: `https://ilianalift-api.ilia-ghasemipor.workers.dev`
- فایل پیکربندی: `wrangler.jsonc`
- فایل ورودی: `src/index.js`
- D1: `ilianalift-app`
- Binding: `DB`
- Database ID: `c0da12db-bd1b-4450-bd76-744b188b891c`
- Origin تنظیم‌شده در پیکربندی: `https://ilianalift.ir`

این اطلاعات از سورس پیکربندی خوانده شده‌اند؛ وجود پیکربندی به‌تنهایی سلامت دامنه، DNS، اتصال مرورگر یا انتشار Production را ثابت نمی‌کند.

## Endpointهای پیاده‌سازی‌شده

### احراز هویت
- `POST /api/auth/signup`: ثبت‌نام با ایمیل، نام، موبایل و رمز عبور
- `POST /api/auth/login`: ورود
- `POST /api/auth/logout`: ابطال نشست جاری
- `GET /api/auth/me`: بازیابی کاربر نشست جاری

رمز عبور با PBKDF2-HMAC-SHA-256 و ۳۱۰٬۰۰۰ تکرار مشتق می‌شود؛ salt تصادفی مجزا است. توکن نشست تصادفی ۲۵۶ بیتی است و فقط hash آن در D1 ذخیره می‌شود. Cookie از نوع HttpOnly و Secure است و در تنظیم فعلی SameSite=None دارد. محدودسازی تلاش‌های ورود/ثبت‌نام از جدول `auth_attempts` استفاده می‌کند.

### پروژه‌ها
- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:id`
- `PUT /api/projects/:id`
- `DELETE /api/projects/:id`

دسترسی این endpointها به کاربر احراز هویت‌شده محدود شده و queryها بر اساس `user_id` محدود می‌شوند.

### مدیریت
- `GET /api/admin/users`: فهرست کاربران؛ فقط برای کاربری که `is_admin` آن در پایگاه داده true باشد.

## جداول مشاهده‌شده
- `users`
- `sessions`
- `elevator_projects`
- `auth_attempts`

در بررسی زنده ۲۰۲۶-۱۲-۱۱، شمار رکوردهای هر چهار جدول صفر بود. این آمار زمان‌مند است و باید پیش از تصمیم عملیاتی دوباره بررسی شود.

## مدل نسخه‌دار پروژه‌ها

- جدول `elevator_projects` با migrationهای `migrations/0001_baseline.sql` و `migrations/0002_versioned_projects.sql` مدیریت می‌شود.
- API پروژه‌ها `schemaVersion: 1`، سند دامنه `document` و `revision` را برمی‌گرداند.
- `PUT /api/projects/:id` در صورت ارسال `expectedRevision` از نوشتن هم‌زمان قدیمی جلوگیری می‌کند؛ تعارض با HTTP 409 و `revision_conflict` اعلام می‌شود.
- تمام خواندن/ویرایش/حذف پروژه‌ها با `user_id` نشست جاری محدود می‌شود؛ پروژهٔ غیرمتعلق 404 می‌دهد.
- payload پروژه حداکثر 64 KiB و پارامترها scalar و محدود هستند.
- پیش‌نویس محلی در مرورگر ذخیره می‌شود؛ منبع حقیقت همچنان D1 است.
- مدل کامل CAD (`EngineeringProjectModel` با schemaVersion 2) هنوز در سند D1 نسخه 1 ذخیره نمی‌شود.
- migration مرحلهٔ دوم فقط برای Preview مجاز است؛ Production در این PR تغییر نمی‌کند.

## محدودیت‌ها و کارهای باز
- نقش‌های مستقل `customer`، `partner` و `admin` در Worker فعلی پیاده نشده‌اند؛ فقط `is_admin` وجود دارد.
- endpoint برای تغییر نقش، bootstrap امن اولین مدیر، دعوت همکار، audit log یا مدیریت سازمانی پروژه‌ها در فایل فعلی دیده نشد.
- تأیید مالکیت ایمیل، بازیابی رمز عبور و OTP پیامکی در endpointهای فعلی پیاده نشده‌اند.
- گردش‌کار استعلام، مشاوره، quotation، سفارش و خدمات پس از فروش هنوز در API دیده نمی‌شود.
- ثبت‌نام عمومی فعلاً کاربر عادی ایجاد می‌کند؛ مسیر bootstrap مدیر باید جداگانه، امن و محدود طراحی شود.
- عملیات پروژه‌ها فقط پروژه‌های متعلق به همان کاربر را هدف می‌گیرند؛ دسترسی مدیر به پروژه‌های همه کاربران هنوز پیاده نشده است.

## اتصال Frontend
`engineering-app/src/lib/api.ts` متغیر `VITE_API_BASE_URL` را می‌خواند و در نبود آن از workers.dev استفاده می‌کند. پس از فعال‌شدن قطعی دامنه و تأیید مسیر same-site، می‌توان hostname اختصاصی API را بررسی کرد؛ در آن زمان سیاست Cookie و CORS نیز باید با معماری نهایی بازبینی شوند.

## نکات عملیاتی
- Secrets باید در تنظیمات امن Cloudflare باشند و هرگز به Git commit نشوند.
- هر تغییر schema باید migration نسخه‌دار و قابل بازبینی داشته باشد؛ migrationهای Supabase موجود در `engineering-app/supabase/` به D1 قابل اعمال نیستند.
- هیچ Build، تست مرورگر یا آزمون امنیتی صرفاً با مشاهده این README تأیید نمی‌شود.
