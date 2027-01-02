# IlianaLift | ایلیانا لیفت

وب‌سایت و پلتفرم تجاری و مهندسی شرکت آسان‌سازان آذر برزین با نام تجاری **ایلیانا لیفت**.

> آسانسور حرفه‌ای، برای ساختمان‌های حرفه‌ای

## مرجع توسعه
- مخزن مرجع: `emanshahbaz405-gif/IlianaLift`
- شاخه اصلی: `main`
- برنامه React/TypeScript: `engineering-app/`
- API فعالِ ثبت‌شده در سورس: Cloudflare Worker با نام `ilianalift-api`
- پایگاه داده متصل به Worker: Cloudflare D1 با نام `ilianalift-app`
- سورس Worker: `cloudflare/worker/`

GitHub مرجع کد و مستندات است. توسعه عادی باید مستقیماً در همین مخزن انجام شود. شاخه یا مخزن موازی ایجاد نشود مگر با اجازه صریح مالک.

## معماری فعلی و مرز اطمینان

### برنامه React
`engineering-app/` برنامه React + TypeScript مبتنی بر Vite است. این برنامه شامل رابط سایت/ورود، داشبورد پروژه، فضای طراحی، کاتالوگ و محاسبات، مدل مرکزی مهندسی و ابزارهای CAD است.

### Backend
`cloudflare/worker/src/index.js` یک Worker مستقل است و به D1 از طریق binding با نام `DB` متصل می‌شود. `engineering-app/src/lib/api.ts` آدرس Worker را از `VITE_API_BASE_URL` می‌گیرد؛ در development بدون env به Worker محلی `127.0.0.1:8787` می‌رود و فقط در build غیرتوسعه‌ای از API Production استفاده می‌کند.

گروه‌های endpoint موجود در سورس فعلی Worker:
- احراز هویت و نشست: ثبت‌نام/ورود/خروج، دریافت کاربر جاری، Google OAuth، OTP تلفن و کنترل نشست
- نقش و مدیریت: customer/partner/admin، تأیید درخواست همکار، owner-only administration و audit log
- پروژه‌ها: CRUD پروژه‌های تجاری، engineering project snapshots و نسخه‌بندی/بازیابی revision
- تجارت: مشاوره، پیام‌های عمومی/پشتیبانی، کاتالوگ قیمت، quote request، price inquiry، quotation، order و after-sales
- همکاری: تخصیص پروژه و سطح دسترسی view/edit برای همکاران تأییدشده
- مدیریت: endpointهای مدیریتی کاربران، همکاران، پروژه‌ها، قیمت‌ها، درخواست‌ها و پیام‌ها

این فهرست وجود مسیرها در سورس را توصیف می‌کند؛ فعال‌بودن provider پیامک/ایمیل، اجرای تمام migrationها روی هر محیط، صحت مجوزها در runtime و سلامت Production باید جداگانه با آزمون end-to-end و بررسی محیط اثبات شود.

### Cloudflare D1
پیکربندی Worker به D1 با binding برابر `DB` متصل است. migrationهای مخزن علاوه بر حساب‌ها و پروژه‌های تجاری، schema مربوط به درخواست‌های همکار، audit log، تخصیص پروژه و engineering project snapshots را تعریف می‌کنند. وضعیت اعمال migrationها و شمار رکوردهای هر محیط باید با D1 همان محیط بررسی شود؛ وجود migration در Git به معنی اعمال‌شدن آن در Preview/Production نیست.

### محیط‌های اجرا

- Local: اجرای Worker با Wrangler در حالت local و frontend روی Vite؛ فایل نمونه `engineering-app/.env.example` آدرس Worker محلی را تعیین می‌کند.
- Preview: Worker مستقل `ilianalift-api-preview` با D1 مستقل `ilianalift-preview` در Cloudflare وجود دارد. آدرس API آن `https://ilianalift-api-preview.ilia-ghasemipor.workers.dev` است. نمونه env در `engineering-app/.env.preview.example` فقط برای اتصال frontend محلی به این API است.
- Production: Worker `ilianalift-api` و D1 `ilianalift-app`. تنظیمات Production فقط در `cloudflare/worker/wrangler.jsonc` است.
- Frontend Preview و انتشار دامنهٔ عمومی هنوز اثبات نشده‌اند؛ CI فقط quality gate است و deployment انجام نمی‌دهد.

## Floot و سورس‌های قدیمی
- سورس آرشیوی Floot پس از ممیزی و ثبت نگاشت قابلیت‌ها از درخت `main` حذف شده است؛ سابقه انتقال و تعیین تکلیف آن در `docs/LEGACY_ARCHIVE_DISPOSITION.md` ثبت شده است.
- پوشه migrationهای قدیمی Supabase از مخزن حذف شده است؛ فقط خلاصه تاریخی و هشدار عدم اجرای آن‌ها در مستندات ممیزی نگهداری می‌شود. معماری فعال از Cloudflare D1 استفاده می‌کند.
- فایل‌های سایت استاتیک قبلی در ریشه، `en/` و `assets/` برای حفظ محتوا نگهداری شده‌اند؛ وجود آن‌ها به‌تنهایی به معنی انتشار سایت روی دامنه نیست.

## قابلیت‌های مهندسی موجود در سورس

- مدل مرکزی پروژه و ساختار پارامتریک
- ابزارهای Sketch و قیود هندسی
- Feature graph و تاریخچه عملیات
- نمایش و تعامل سه‌بعدی مبتنی بر Three.js
- اجرای هندسه OCCT از طریق Web Worker و بسته `occt-wasm@5.27.0`
- مسیرهای کدنویسی‌شده برای Primitive، Extrude/Revolve از Sketch، Hole، Loft، Sweep، Boolean، Fillet، Chamfer، Shell، Pattern، Offset و Transform
- ورود/خروج STEP، BREP و STL، واردکردن اسمبلی XCAF/STEP و خروجی GLB
- بررسی تداخل و تولید نقشه چندنما به SVG

وجود مسیر کد، تضمین صحت هندسی یا پوشش کامل موارد صنعتی نیست. حل‌گر Sketch، حل حرکت اسمبلی، persistent topology، داده قطعات سازندگان، نقشه ساخت و محاسبات استاندارد هنوز به اعتبارسنجی مهندسی و آزمون‌های مرجع نیاز دارند.

## موارد تکمیل‌نشده مهم

- آزمون end-to-end مسیرهای احراز هویت، Google OAuth، OTP، customer/partner/admin و کنترل مجوزها روی D1 محیط هدف
- تأیید فعال بودن provider پیامک/ایمیل و اجرای migrationهای لازم در Preview/Production
- تکمیل نقشه‌های ساخت و هندسه‌های واقعی CAD؛ Featureهای موجود هنوز برای همه حالت‌ها با fixture مرجع اعتبارسنجی نشده‌اند.
- تکمیل زنجیر پله‌برقی C-13T: roller width، plate contour، bush fit، step attachment/axle و sprocket tooth profile مستند/تأییدشده
- تکمیل shaft/bearing، guide rail section، truss structure، تحلیل بار و interference واقعی assembly
- تکمیل نقشه ساخت/نصب، GD&T معتبر و BOM خرید/ساخت با منبع و مشخصات قطعه
- تکمیل گیت‌های traction و hydraulic jack ports/hoses بر اساس datasheet سازنده
- میزبانی first-party فایل‌های JS/WASM مربوط به OCCT؛ Worker فعلی هنوز به CDN عمومی وابسته است.
- آزمون مرورگر/موبایل، کارایی، recovery و اتصال واقعی Preview؛ انتشار دامنه و Production همچنان نیازمند تأیید مستقل است.

## توسعه و اعتبارسنجی

اسکریپت‌های برنامه در `engineering-app/package.json` شامل `dev`، `lint`، `typecheck` و `build` هستند. CI موجود در GitHub نیز می‌تواند برخی بررسی‌ها را خودکار اجرا کند. اجرای محلی تست/Build یا تغییر Production باید مطابق اجازه مالک باشد؛ اجرای خودکار CI با آزمون میدانی CAD یا تأیید مهندسی یکسان نیست.


## ممیزی جاری
- گزارش ممیزی مخزن، شاخه‌ها، CI و گیت‌های مهندسی: `docs/PROJECT_REPOSITORY_AUDIT_2027-01-02.md`
- کتابخانه منابع نقشه و کاتالوگ پله‌برقی: `docs/ESCALATOR_REFERENCE_LIBRARY_2027-01-02.md`
- آخرین CI تأییدشده روی main: commit `8afacb7af13b078d360b5ae5e4bb5e7931afa8a5`؛ 34 فایل آزمون و 355 آزمون موفق، به‌علاوه build و OCCT workflows موفق.

## هویت و اطلاعات تجاری
- نام حقوقی: شرکت آسان‌سازان آذر برزین
- نام تجاری: ایلیانا لیفت
- خدمات: طراحی و مشاوره، تأمین تجهیزات، نصب و راه‌اندازی، سرویس و نگهداری، تعمیر و رفع خرابی، نوسازی آسانسور
- تلفن و نشانی درج‌شده در محتوای اولیه سایت باید پیش از انتشار عمومی دوباره توسط مالک تأیید شوند.

## اصول امنیت و ایمنی
- هیچ رمز، token، کلید API، session یا داده شخصی مشتری در Git ثبت نشود.
- نقش و مجوز باید سمت سرور بررسی شود؛ محافظت رابط کاربری به‌تنهایی کافی نیست.
- محاسبات و هندسه تا زمان اعتبارسنجی مستقل، خروجی تأییدشده ساخت/نصب یا گواهی انطباق نیستند.
- آمار، قیمت، گواهی و ادعاهای سازنده بدون منبع معتبر منتشر نشوند.
- تغییر DNS، دامنه، انتشار Production یا عملیات مخرب داده فقط با تأیید صریح مالک انجام شود.
