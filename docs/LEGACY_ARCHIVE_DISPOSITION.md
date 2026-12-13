# نتیجه ممیزی و تعیین تکلیف آرشیوهای Floot و Supabase

تاریخ: 2026-12-13  
مخزن مرجع: `emanshahbaz405-gif/IlianaLift`  
شاخه: `main`  
وضعیت: ممیزی قابلیت‌ها انجام شد؛ آرشیوهای Floot و Supabase پس از ثبت این سند از درخت `main` حذف شدند.

## تصمیم خلاصه

- هیچ کد اجرایی Floot یا migration مربوط به Supabase نباید به‌عنوان Backend یا runtime فعال استفاده شود.
- قابلیت‌های اصلی مهندسی که ارزش نگهداری داشته‌اند، در برنامه فعال `engineering-app/` و Worker فعال Cloudflare موجودند.
- دو مجموعه آزمون قدیمی Floot که پوشش رگرسیون مفیدی برای هسته پاکتی آسانسور و محاسبات مقدماتی داشتند، به تست‌های برنامه فعال منتقل شدند.
- UI مدیریت کاربران Floot و endpointهای مربوط به آن فقط مرجع نیازمندی هستند؛ کپی مستقیم آن‌ها امن/سازگار نیست، چون به session، Kysely، PostgreSQL و runtime اختصاصی Floot وابسته‌اند.
- چهار migration قدیمی Supabase صرفاً تاریخچه مدل داده و سیاست‌های RLS هستند؛ به D1 قابل اجرا نیستند و نباید اجرا شوند.
- هیچ داده زنده، حساب، رمز، کلید، secret یا dump پایگاه داده از Floot یا Supabase در این انتقال دریافت نشده است.

## ۱. اقلام ارزشمند Floot و مقصد آن‌ها

| قابلیت/فایل تاریخی | مقصد فعال یا تصمیم | وضعیت |
|---|---|---|
| `floot-app/helpers/engineeringProjectModel.tsx` | `engineering-app/src/engineering/engineeringProjectModel.tsx` | همان blob؛ مدل مرکزی از قبل منتقل شده است. |
| `floot-app/helpers/engineeringHistory.ts` | `engineering-app/src/engineering/engineeringHistory.ts` | همان blob؛ Undo/Redo موجود است. |
| `floot-app/helpers/manufacturerEvidence.ts` | `engineering-app/src/engineering/manufacturerEvidence.ts` | همان blob؛ شواهد سازنده در برنامه فعال موجود است. |
| `floot-app/helpers/sketchCurves.ts` | `engineering-app/src/engineering/sketchCurves.ts` | همان blob؛ Arc و NURBS sampling منتقل شده است. |
| `floot-app/workers/ifc-import-worker.js` | `engineering-app/public/workers/ifc-import-worker.js` | همان blob؛ worker واردکردن IFC از قبل منتقل شده است. |
| `floot-app/helpers/liftCadCore.tsx` | `engineering-app/src/engineering/liftCadCore.tsx` | نسخه فعال جداگانه نگهداری می‌شود؛ کپی تاریخی جایگزین نشود. |
| `floot-app/helpers/liftDesignEngine.tsx` | `engineering-app/src/engineering/liftDesignEngine.tsx` | نسخه فعال توسعه‌یافته با metadata فرضیات محاسبه وجود دارد. |
| `floot-app/helpers/escalatorDesignEngine.tsx` | `engineering-app/src/engineering/escalatorDesignEngine.tsx` | نسخه فعال توسعه‌یافته و اعتبارسنجی ورودی وجود دارد. |
| `floot-app/helpers/persistentTopology.ts` | `engineering-app/src/engineering/persistentTopology.ts` | نسخه فعال متفاوت/توسعه‌یافته؛ جایگزینی ممنوع. |
| `floot-app/helpers/occtFeatureExecutor.ts` | `engineering-app/src/engineering/occtFeatureExecutor.ts` | نسخه فعال متفاوت و متصل به مدل مرکزی وجود دارد. |
| `floot-app/workers/occt-cad-worker.js` | `engineering-app/public/workers/occt-cad-worker.js` | worker فعال نسخه مستقل و توسعه‌یافته است؛ کپی تاریخی جایگزین نشود. |
| `floot-app/components/*CAD/Engineering*` | `engineering-app/src/components/cad/` | پنل‌های فعال معادل دارند؛ تفاوت رفتار باید موردی بررسی شود، نه کپی یک‌جای کامپوننت‌ها. |
| `floot-app/pages/escalator-workspace.tsx` | `engineering-app/src/pages/AdvancedCadWorkbench.tsx` و مسیر انتخاب `escalator` در `CadWorkspacePage.tsx` | گردش‌کار فعال آسانسور/پله‌برقی از workbench مشترک استفاده می‌کند؛ صفحه Floot به علت اتصال به endpointهای Floot منتقل نشد. |
| `floot-app/pages/admin.tsx` و `floot-app/endpoints/admin/*` | نیازمندی برای پنل مدیر در Cloudflare | رابط و endpointها به Floot/Kysely وابسته‌اند؛ منطق نقش‌ها و آخرین مدیر باید با Worker و D1 بازطراحی شود. |
| `floot-app/endpoints/auth/*` و `floot-app/helpers/db.tsx` و session helpers | عدم انتقال مستقیم | به احراز هویت، session و پایگاه داده Floot وابسته‌اند؛ احراز هویت فعال Cloudflare مرجع است. |
| `floot-app/migrations/*` | آرشیو تاریخی/مرجع طراحی | migrationهای PostgreSQL اجراشدنی روی D1 نیستند. |
| `floot-app/workers/ifc-import-worker.js` | مسیر فعال فوق | فایل فعال دقیقاً همان محتوا را دارد؛ انتقال دوباره لازم نیست. |
| `floot-app/pages/__dev.occt-prototype*` و `occt-poc-worker.js` | عدم انتقال | نمونه اولیه قدیمی است؛ مسیر CAD/OCCT فعال از آن جدا شده است. |

### تست‌های منتقل‌شده

دو فایل آزمون قدیمی Floot، با importهای متناسب با معماری React فعال، به برنامه اصلی اضافه شدند:

- `engineering-app/tests/liftCadCoreRegression.test.ts`
- `engineering-app/tests/liftDesignEngineRegression.test.ts`

فرمان تست `engineering-app/package.json` نیز برای واردکردن این دو فایل به مجموعه تست ثبت‌شده به‌روزرسانی شد. **هیچ تست، Build یا CI در این مرحله اجرا نشده است**؛ بنابراین نتیجه قبولی آن‌ها هنوز تأیید نشده است.

## ۲. ارزش اطلاعاتی migrationهای Supabase

چهار فایل زیر اطلاعات تاریخی مفیدی از طراحی اولیه داده و مجوزها دارند:

1. `engineering-app/supabase/migrations/20261104134543_create_profiles_and_elevator_projects.sql`
   - جدول‌های profile و elevator_projects، مالکیت کاربر و RLS.
2. `engineering-app/supabase/migrations/20261105183942_make_phone_nullable.sql`
   - تغییر سیاست شماره تلفن در ثبت‌نام.
3. `engineering-app/supabase/migrations/20261105184240_add_admin_role.sql`
   - نقش مدیر و دسترسی مدیریتی؛ شامل سیاستی که در مرحله بعد نیاز به اصلاح recursion داشته است.
4. `engineering-app/supabase/migrations/20261106060648_fix_recursive_rls_admin.sql`
   - اصلاح recursion سیاست RLS با تابع SECURITY DEFINER.

این فایل‌ها برای فهم تاریخچه نیازمندی‌ها و اشتباهات طراحی اولیه مفیدند، اما مقصد اجرایی آن‌ها Cloudflare D1 نیست. معادل‌های موردنیاز باید با migrationهای SQLite/D1 مستقل طراحی شوند. هیچ‌یک از این چهار فایل نباید در Supabase یا D1 اجرا شود.

## ۳. نکته‌های باقی‌مانده از آرشیوها که باید در برنامه فعال بازسازی شوند

### پنل مدیریت

Floot یک صفحه فهرست کاربران با جست‌وجو، شمارش مشتری/همکار/مدیر و تغییر نقش داشت. این تجربه کاربری مفید است، اما endpoint قدیمی به session Floot و Kysely متصل است. در برنامه فعال، `GET /api/admin/users` وجود دارد، اما مدل مجوز فعلی فقط `is_admin` است و endpoint امن تغییر نقش برای customer/partner/admin در سورس بررسی‌شده دیده نشد. این قابلیت باید در Cloudflare Worker بازسازی شود، نه با انتقال endpoint قدیمی.

### گردش‌کار پله‌برقی

صفحه Floot جداگانه بود؛ در برنامه فعال، `CadWorkspacePage.tsx` امکان ورود به workbench با `equipmentType="escalator"` را می‌دهد و `AdvancedCadWorkbench.tsx` مدل مشترک آسانسور/پله‌برقی را می‌سازد. صفحه تاریخی به‌صورت مستقیم کپی نمی‌شود. پوشش کامل UX و ذخیره/بازیابی پروژه پله‌برقی همچنان باید در مرحله آزمون workflow تأیید شود.

### واردکردن IFC

worker و رابط واردکردن IFC از قبل در برنامه فعال وجود دارند. دارایی‌های Web-IFC همچنان از CDN بارگیری می‌شوند؛ این مسئله در گزارش اصلاحی به‌عنوان کار میزبانی و نسخه‌بندی دارایی‌ها ثبت شده است.

## ۴. نتیجه جست‌وجوی وابستگی‌های runtime

در جست‌وجوی سورس فعال، import اجرایی از `floot-app/` یا فراخوانی runtime مربوط به Supabase مشاهده نشد. ارجاع‌های باقی‌مانده عمدتاً در مستندات ممیزی و READMEهای توضیحی هستند. پیش از حذف پوشه‌ها، یک جست‌وجوی نهایی روی شاخه جاری و تأیید build/import graph باید در زمان مجاز اجرای تست انجام شود.

## ۵. نتیجه حذف آرشیوها

پس از تکمیل inventory و جست‌وجوی وابستگی‌های runtime، این دو درخت از شاخه `main` حذف شدند:

- `floot-app/` — ۲۶۲ فایل تاریخی؛ هیچ import اجرایی از برنامه فعال به آن باقی نمانده است.
- `engineering-app/supabase/` — چهار migration قدیمی؛ هیچ‌کدام اجرا نشده‌اند و برای Cloudflare D1 معتبر نیستند.

فایل‌های فعال OCCT و IFC در `engineering-app/public/workers/` باقی مانده‌اند و runtime فعال از مسیرهای محلی `/workers/occt-cad-worker.js` و `/workers/ifc-import-worker.js` استفاده می‌کند. مستندات این سند، ممیزی انتقال و گزارش اصلاحی برای نگهداری سابقه باقی می‌مانند.

پنل مدیریت Floot به‌صورت مستقیم منتقل نشد؛ به‌جای آن، نقش‌های customer/partner/admin در Worker و D1 بازسازی شده‌اند. رابط کامل مدیریت کاربران و گردش‌کارهای تجاری هنوز باید در برنامه فعال تکمیل شوند.

## ۶. وضعیت commitهای این مرحله

- قابلیت‌های اصلی CAD/مدل/محاسبات و دو مجموعه regression test ارزشمند به مسیرهای فعال منتقل یا با نسخه فعال جایگزین شدند.
- دو آرشیو Floot و Supabase از `main` حذف شدند؛ هیچ داده زنده یا secret از آن‌ها منتقل نشده است.
- Worker و migrationهای جدید نقش و OTP در سورس ثبت شده‌اند؛ اعمال migration روی D1، تنظیم secretها و Deploy انجام نشده است.
