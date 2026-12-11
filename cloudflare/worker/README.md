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

### پروژه کامل مهندسی CAD
- `GET /api/engineering-projects`: فهرست پروژه‌های متعلق به نشست جاری
- `POST /api/engineering-projects`: ایجاد پروژه و snapshot اولیه
- `GET /api/engineering-projects/:id`: بازیابی snapshot کامل آخرین نسخه
- `GET /api/engineering-projects/:id/versions`: فهرست نسخه‌های immutable
- `GET /api/engineering-projects/:id/versions/:revision`: بازیابی یک نسخه تاریخی
- `PUT /api/engineering-projects/:id`: ذخیره snapshot جدید با `expectedRevision` اجباری
- `DELETE /api/engineering-projects/:id`: حذف پروژه و snapshotهای آن

این API مستقل از API پارامترمحور قدیمی است. داده‌های مدل CAD، قطعات، هندسه/مش OCCT، اسمبلی، Sketch، قیود، Feature History، تحلیل و بازبینی در snapshot کامل ذخیره می‌شوند. هر snapshot به UTF-8 chunkهای 24 KiB تقسیم و در D1 نگهداری می‌شود؛ حداکثر سند 5 MiB و 256 chunk است. خواندن، ترتیب chunkها و SHA-256 هر chunk و کل سند را بررسی می‌کند. هر ذخیره یک revision تغییرناپذیر می‌سازد و با revision مورد انتظار جلوی overwrite هم‌زمان را می‌گیرد.

جداول افزوده‌شده با migration `0003_engineering_project_snapshots.sql`: `engineering_projects`, `engineering_project_snapshots`, `engineering_project_chunks`. این migration در D1 Preview با موفقیت اجرا و جدول‌ها و migration ledger بررسی شده‌اند. هیچ تغییری روی D1 Production اعمال نشده است.

دسترسی این endpointها به کاربر احراز هویت‌شده محدود شده و queryها بر اساس `user_id` محدود می‌شوند.

### مدیریت
- `GET /api/admin/users`: فهرست کاربران؛ فقط برای کاربری که `is_admin` آن در پایگاه داده true باشد.

## جداول مشاهده‌شده
- `users`
- `sessions`
- `elevator_projects`
- `auth_attempts`

در بررسی زنده ۲۰۲۶-۱۲-۱۱، شمار رکوردهای هر چهار جدول صفر بود. این آمار زمان‌مند است و باید پیش از تصمیم عملیاتی دوباره بررسی شود.

## محدودیت‌ها و کارهای باز
- نقش‌های مستقل `customer`، `partner` و `admin` در Worker فعلی پیاده نشده‌اند؛ فقط `is_admin` وجود دارد.
- endpoint برای تغییر نقش، bootstrap امن اولین مدیر، دعوت همکار، audit log یا مدیریت سازمانی پروژه‌ها در فایل فعلی دیده نشد.
- تأیید مالکیت ایمیل، بازیابی رمز عبور و OTP پیامکی در endpointهای فعلی پیاده نشده‌اند.
- گردش‌کار استعلام، مشاوره، quotation، سفارش و خدمات پس از فروش هنوز در API دیده نمی‌شود.
- ثبت‌نام عمومی فعلاً کاربر عادی ایجاد می‌کند؛ مسیر bootstrap مدیر باید جداگانه، امن و محدود طراحی شود.
- عملیات پروژه‌ها فقط پروژه‌های متعلق به همان کاربر را هدف می‌گیرند؛ دسترسی مدیر به پروژه‌های همه کاربران هنوز پیاده نشده است.

## محیط Preview

- Worker: `ilianalift-api-preview`
- URL: `https://ilianalift-api-preview.ilia-ghasemipor.workers.dev`
- D1: `ilianalift-preview`
- D1 ID: `e4493004-2487-4a53-b5d7-03e7f6b03627`
- Binding: `DB`
- Origin مجاز فعلی: `http://localhost:5173` (طبق تنظیم Worker آزمایشی)
- پیکربندی قابل بازبینی: `wrangler.preview.jsonc`

این Worker و D1 از Production جدا هستند. هیچ دادهٔ Production به Preview کپی نشده است. frontend Preview میزبانی نشده و CI استقرار انجام نمی‌دهد.

## اتصال Frontend
`engineering-app/src/lib/api.ts` متغیر `VITE_API_BASE_URL` را می‌خواند؛ در development بدون env به Worker محلی می‌رود و در build Production از workers.dev استفاده می‌کند. برای frontend محلی متصل به Preview از `engineering-app/.env.preview.example` استفاده کنید. پس از فعال‌شدن قطعی دامنه و تأیید مسیر same-site، می‌توان hostname اختصاصی API را بررسی کرد؛ در آن زمان سیاست Cookie و CORS نیز باید با معماری نهایی بازبینی شوند.

## نکات عملیاتی
- Secrets باید در تنظیمات امن Cloudflare باشند و هرگز به Git commit نشوند.
- هر تغییر schema باید migration نسخه‌دار و قابل بازبینی داشته باشد؛ migrationهای Supabase موجود در `engineering-app/supabase/` به D1 قابل اعمال نیستند.
- هیچ Build، تست مرورگر یا آزمون امنیتی صرفاً با مشاهده این README تأیید نمی‌شود.
