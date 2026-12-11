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


## تفکیک محیط‌ها و قرارداد frontend

- برنامه منتخب frontend در `engineering-app/` است و آدرس API را از `VITE_API_BASE_URL` می‌گیرد.
- درخواست‌های نشست و پروژه از مرورگر باید cookie را با `credentials: include` ارسال کنند. سیاست CORS، origin و SameSite باید با دامنه واقعی frontend تطبیق داده شود؛ مقدار `APP_ORIGIN` به‌تنهایی اثبات اتصال دامنه نیست.
- Local باید با `wrangler dev --local` و D1 محلی جدا از D1 production اجرا شود. قبل از استفاده از داده محلی، migrationهای D1 و مسیر آن‌ها را بازبینی کنید؛ migrationهای Supabase قابل اجرا روی D1 نیستند.
- Backend preview مستقل ایجاد شده است: Worker `ilianalift-api-preview` و D1 `ilianalift-preview` با jurisdiction برابر `eu`. هیچ داده production کپی نشده است.
- پیکربندی مستقل آن در `wrangler.preview.jsonc` و schema baseline در `migrations/0001_init.sql` قرار دارد. هیچ‌گاه این config را با config production جایگزین نکنید.
- CI فقط quality gate است و Worker یا frontend را deploy نمی‌کند. Frontend preview هنوز میزبانی نشده است.
- Production فعلی همان Worker و D1 ثبت‌شده در ابتدای این سند است. این مرحله هیچ تغییری در Worker مستقر، D1، secrets، DNS یا دامنه ایجاد نمی‌کند.
