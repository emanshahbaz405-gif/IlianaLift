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

جداول افزوده‌شده با migration `0003_engineering_project_snapshots.sql`: `engineering_projects`, `engineering_project_snapshots`, `engineering_project_chunks`. این migration در D1 Preview با موفقیت اجرا و migration ledger آن شامل نسخه‌های 0001 تا 0003 است. ممیزی زنده ۲۰۲۶-۱۲-۱۴ نشان داد این جداول در D1 Production هنوز وجود ندارند؛ بنابراین قابلیت ذخیره snapshot کامل در Production تا اعمال migrationها و انتشار نسخه سازگار تأییدشده نیست.

دسترسی این endpointها به کاربر احراز هویت‌شده محدود شده و queryها بر اساس `user_id` محدود می‌شوند.

### مدیریت و تجارت
- `GET /api/admin/users` و `POST /api/admin/users/:id/role`: فهرست کاربران و تغییر نقش توسط مدیر.
- مسیرهای مدیریتی درخواست مشاوره، استعلام قیمت، پیش‌فاکتور، سفارش و خدمات پس از فروش در سورس فعلی Worker پیاده‌سازی شده‌اند.
- نقش‌های `customer`، `partner` و `admin` در سورس Worker وجود دارند؛ اما migration 0004 تا 0007 هنوز در D1 Production اعمال نشده‌اند. وجود endpoint در Git به‌معنای فعال بودن آن در Worker مستقر نیست.

## وضعیت زنده D1 — ۲۰۲۶-۱۲-۱۴

ممیزی read-only روی D1 متصل به Worker Production (`ilianalift-app`) این چهار جدول را مشاهده کرد: `users`, `sessions`, `elevator_projects`, `auth_attempts`. شمار رکورد هر چهار جدول در زمان ممیزی صفر بود. جدول `d1_migrations` و migration ledger در این دیتابیس وجود نداشت.

ستون‌های `schema_version` و `revision` در `elevator_projects` و ستون `role` در `users` نیز وجود نداشتند. جدول‌های snapshot، OTP، مشاوره و تجارت هم در Production موجود نبودند. بنابراین migrationهای 0002 تا 0007 در Production اعمال نشده‌اند؛ migration 0001 هم به‌صورت schema baseline حاضر است ولی در ledger ثبت نشده است.

در D1 Preview، جدول‌های snapshot و `d1_migrations` وجود دارند و ledger نسخه‌های 0001، 0002 و 0003 را ثبت کرده است. این وضعیت Preview را نباید با Production اشتباه گرفت.

## محدودیت‌ها و کارهای باز
- کد RBAC، تغییر نقش، audit log و bootstrap یک‌باره مدیر در main وجود دارند؛ اما migration 0004 در D1 Production اعمال نشده و Worker Production با آخرین main همگام‌سازی و Deploy نشده است.
- کد OTP، ticket یک‌بارمصرف و درخواست مشاوره در main وجود دارند؛ اما جداول 0005 و 0006 و Secrets پیامک/OTP در Production آماده نشده‌اند و SMS واقعی آزموده نشده است.
- API تجارت در main وجود دارد؛ اما migration 0007 در Production اعمال نشده است. سیاست حقوقی قیمت‌گذاری و پیش‌فاکتور نیز باید پیش از استفاده عمومی تأیید شود.
- نقش `partner` تعریف شده، اما واگذاری پروژه و دسترسی محدود همکار به پروژه‌های مشخص پیاده‌سازی نشده است؛ نقش به‌تنهایی مجوز دسترسی به پروژه مشتری نیست.
- تأیید مالکیت ایمیل و بازیابی رمز عبور در مسیرهای جاری تکمیل نشده‌اند.
- API پروژه‌ها در Worker به مالکیت `user_id` محدود است. دسترسی مدیر/همکار به پروژه‌های دیگران باید با سیاست صریح و audit trail پیاده شود.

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


## انتشار واقعی و دامنه — ممیزی ۲۰۲۶-۱۲-۱۴

- Worker با نام `ilianalift-api` در Cloudflare مستقر است و در آخرین مشاهده، نسخه فعال آن در ۱۰۰٪ ترافیک قرار داشت؛ تاریخ ایجاد deployment برابر ۲۰۲۶-۱۲-۱۱ بود. این نسخه از commit فعلی main جدیدتر نیست و همگامی آن با سورس جاری اثبات نشده است.
- ورودی Worker مشاهده‌شده فقط hostname موقت `ilianalift-api.ilia-ghasemipor.workers.dev` بود؛ در نمودار Worker، Custom Domain و Route اختصاصی دیده نشد.
- Zone دامنه `ilianalift.ir` در Cloudflare فعال است، اما در ممیزی DNS هیچ رکورد ذخیره‌شده‌ای برنگشت. بنابراین اتصال دامنه و Frontend عمومی از Cloudflare تأیید نشده است.
- میزبانی Frontend Production و فرایند Deploy آن هنوز انتخاب/اثبات نشده‌اند. CI مخزن به‌تنهایی انتشار سایت یا Worker نیست.
- راهنمای اجرای کنترل‌شده migrationها و انتشار در `docs/PRODUCTION_DEPLOYMENT_READINESS.md` ثبت شده است.


## ورود و اتصال حساب گوگل — افزوده‌شده در ۲۰۲۶-۱۲-۱۸

- مسیر شروع: `GET /api/auth/google/start`
- مسیر بازگشت: `GET /api/auth/google/callback`
- Redirect URI ثبت‌شده در پیکربندی Worker: `https://api.ilianalift.ir/api/auth/google/callback`
- متغیر عمومی Worker: `GOOGLE_CLIENT_ID`
- Secret موردنیاز Worker: `GOOGLE_CLIENT_SECRET` (فقط در Cloudflare Secrets؛ هرگز در Git یا Frontend قرار نگیرد)
- migration جدید: `0054_google_oauth.sql`؛ افزودن `google_sub` یکتا، `email_verified` و جدول موقت state/nonce در همان D1.
- اعتبارسنجی سمت Worker شامل state یک‌بارمصرف، nonce، امضای RS256 با JWKS گوگل، issuer، audience، زمان انقضا و `email_verified` است.
- حساب جدید Google به جدول مرکزی `users` اضافه می‌شود؛ حساب‌های موجود و نقش‌هایشان حفظ می‌شوند. ایمیل Gmail/Workspace تأییدشده می‌تواند به رکورد هم‌نام متصل شود؛ ایمیل شخص ثالث هم‌نام بدون اتصال صریح حساب موجود، رد می‌شود تا حساب تکراری یا تصاحب حساب ایجاد نشود.
- کاربر واردشده می‌تواند از سربرگ سایت «اتصال حساب گوگل» را انتخاب کند؛ برای اتصال، ایمیل حساب گوگل باید با ایمیل حساب جاری یکسان باشد.
- migration `0054_google_oauth.sql` در D1 Production در ۲۰۲۶-۱۲-۱۷ با موفقیت اعمال و در ledger با شناسه ۵۴ ثبت شد؛ ستون‌ها و جدول state پس از اجرا به‌صورت read-only تأیید شدند. Worker `ilianalift-api` نیز نسخه ۹۰ را با مسیرهای OAuth و متغیرهای Client ID و Redirect URI فعال دارد. تغییرات رابط کاربری در `main` ثبت شده‌اند، اما نسخه فعلی Worker سایت `ilianalift-site` قدیمی‌تر است و انتشار build فرانت‌اند پس از تکمیل تنظیم Redirect URI در Google Console باید انجام و بررسی شود.


## Live refresh — 2026-12-19

A new read-only Production check supersedes the earlier 2026-12-14 D1 statements in this README. The live D1 database now contains the support-inbox tables and `d1_migrations` records `0057_support_inbox.sql`; the core RBAC, engineering, OTP, consultation, commercial and pricing tables are also present. The migration ledger contains 58 entries, including two distinct files with the `0054_` prefix. Do not replay or rename either entry without a reviewed migration reconciliation.

The live `users` table includes `role`, `google_sub` and `email_verified`; it currently contains five accounts. The support-inbox tables currently contain zero conversations/messages/email logs. `PRAGMA foreign_key_check` returned no violations.

The deployed API Worker has `DB` and Cloudflare Email Sending `EMAIL` bindings, plus Google OAuth, Turnstile and admin-owner secret bindings. The frontend Worker is deployed with Static Assets. These observations confirm current resource configuration, not successful user-level email delivery or cross-account authorization tests. See `docs/PRODUCTION_DEPLOY_AUTOMATION.md` for the new CI-gated release workflow.


**Migration ledger exception:** the Production ledger is missing `0057_native_google_auth_handoff.sql`, although its table and expiry index exist and match the migration's intended schema. This is an unresolved ledger/schema reconciliation, not proof the table is missing. Do not manually edit `d1_migrations`; the new deployment workflow blocks while this mismatch remains.

The deployment preflight has a narrowly scoped exception for `0057_native_google_auth_handoff.sql`: it verifies the already-existing table, expiry index, expected columns and user foreign key, but does not edit the migration ledger. All other repository migration files must be present in the Production ledger before automated deployment proceeds.
