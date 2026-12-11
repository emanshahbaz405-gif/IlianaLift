# IlianaLift Engineering App

برنامه اصلی رابط کاربری مهندسی IlianaLift در این مخزن، یک برنامه React + TypeScript مبتنی بر Vite است.

## اجزای اصلی
- `src/`: رابط کاربری، احراز هویت، داشبورد، طراح، کاتالوگ، محاسبات و CAD
- `public/workers/`: Web Workerهای CAD؛ از جمله `occt-cad-worker.js`
- `src/engineering/`: مدل مرکزی پروژه، Feature graph، اجرای OCCT و persistent topology
- `src/lib/api.ts`: آدرس API
- `package.json` و `package-lock.json`: وابستگی‌ها و اسکریپت‌ها

## Backend مرجع فعلی
برنامه از Cloudflare Worker استفاده می‌کند؛ آدرس پایه از متغیر `VITE_API_BASE_URL` خوانده می‌شود. در development بدون env، برنامه به Worker محلی `http://127.0.0.1:8787` وصل می‌شود؛ در build غیرتوسعه‌ای، fallback به `https://ilianalift-api.ilia-ghasemipor.workers.dev` است.

برای اتصال frontend محلی به API Preview، مقادیر `engineering-app/.env.preview.example` را در `.env.local` قرار دهید. این کار frontend را deploy نمی‌کند.

Worker در مسیر `cloudflare/worker/` و پایگاه داده آن Cloudflare D1 است. قرارداد endpointها و محدودیت‌های فعلی در `cloudflare/worker/README.md` ثبت شده‌اند.

## Supabase قدیمی
پوشه `supabase/migrations/` و هر فایل مرتبط با Supabase فقط آثار واردشده از مخزن قبلی هستند. این migrationها در D1 اجراشدنی نیستند و به پایگاه داده فعلی اعمال نشده‌اند. برای IlianaLift پروژه Supabase جدیدی نسازید، پروژه دیگری را وصل نکنید و این migrationها را اجرا نکنید. حذف این فایل‌های تاریخی نیز تا زمان تکمیل inventory و اطمینان از نبود وابستگی/نیاز مهاجرت انجام نشود.

## محیط‌های local و preview

- `cp .env.example .env.local` برای API محلی.
- `cp .env.preview.example .env.local` برای اتصال frontend محلی به API آزمایشی Cloudflare.
- فایل `cloudflare/worker/wrangler.preview.jsonc` فقط به Worker و D1 آزمایشی اشاره می‌کند؛ برای Production از `wrangler.jsonc` استفاده می‌شود.
- CI استقرار خودکار ندارد. frontend عمومی/Preview هنوز میزبانی تأییدشده‌ای ندارد.

## توسعه محلی
از این مسیر:
- `npm install`
- `npm run dev`
- `npm run lint`
- `npm run typecheck`
- `npm run build`

این دستورات راهنمای توسعه‌اند؛ اجرای آن‌ها در هر نوبت نیازمند رعایت دستور فعلی مالک درباره مجازبودن تست و Build است.

## OCCT
Worker از `occt-wasm@5.27.0` و فایل WASM متناظر از CDN عمومی jsDelivr بارگیری می‌کند. این وابستگی هنوز self-host نشده است. جزئیات و گیت‌های انتقال به میزبانی تحت کنترل IlianaLift در `docs/OCCT_ASSET_SELF_HOSTING.md` آمده است.

## ایمنی مهندسی
خروجی‌های محاسباتی و CAD تا زمان آزمون با داده‌های مرجع، بازبینی متخصص و تأیید استانداردهای مربوطه، ابزار طراحی/برآورد هستند و نباید به‌عنوان نقشه ساخت یا تأییدیه نصب و انطباق استفاده شوند.
