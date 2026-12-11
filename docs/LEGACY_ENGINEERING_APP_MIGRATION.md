# ممیزی و برنامه انتقال قابلیت‌های engineering-app به Floot

تاریخ ممیزی: 2026-12-11  
مخزن: `emanshahbaz405-gif/IlianaLift`  
مبنای بررسی: شاخه `main`، commit `0748d5ac2a37b07e0de01b509fabb52b3a9d69ba`  
شاخه اجرای انتقال: `migration/legacy-capability-transfer`

## قواعد مهاجرت

- `floot-app/` تنها مقصد برنامه فعال است.
- `engineering-app/` تا پایان انتقال و تأیید کاربر حفظ می‌شود؛ در این مرحله هیچ فایل یا migration قدیمی حذف نمی‌شود.
- دیتابیس و احراز هویت Supabase قدیمی دوباره فعال یا به برنامه جدید متصل نمی‌شوند.
- مدل `EngineeringProjectModel` در `floot-app/helpers/engineeringProjectModel.tsx` مرجع واحد پارامترها، قطعات، Sketch، Feature، Assembly، محاسبات و سوابق بازبینی است.
- قابلیت تکراری دوباره ساخته نمی‌شود؛ نسخه فعال Floot مرجع می‌ماند و نسخه قدیمی فقط تا پایان انتقال نگهداری می‌شود.
- به درخواست مالک پروژه، در این مرحله هیچ تست، Build یا آزمون اجرایی اجرا نمی‌شود.
- تغییرات فقط روی شاخه انتقال انجام می‌شوند؛ merge، انتشار و حذف برنامه قدیمی نیازمند تأیید جداگانه مالک است.

## ۱. موجودی کامل قابلیت‌های برنامه قدیمی

### ۱.۱ تجربه عمومی، صفحات و مسیریابی

| قابلیت | فایل‌های قدیمی | رفتار موجود |
|---|---|---|
| صفحه اصلی و معرفی محصول | `src/pages/HomePage.tsx` | معرفی سرویس، پیام اصلی، CTA شروع طراحی، نمایش دسته‌ها و مراحل کار |
| انتخاب نوع پروژه | `src/pages/NewProjectPage.tsx`, `src/components/CategoryCard.tsx` | انتخاب یکی از هفت دسته آسانسور/پله‌برقی و شروع فرم همان دسته |
| سربرگ سایت | `src/components/SiteHeader.tsx` | خانه، داشبورد، CAD، ورود/خروج، تغییر زبان و منوی موبایل |
| پابرگ و هویت بصری | `src/components/SiteFooter.tsx`, `src/components/Logo.tsx` | برند و لینک‌های پابرگ |
| مسیریابی برنامه | `src/App.tsx`, `src/lib/view.ts` | صفحه‌های خانه، احراز هویت، داشبورد، پروژه جدید، طراح و CAD؛ محافظت از صفحات کاربری |
| طراحی واکنش‌گرا و PWA | `src/index.css`, `public/manifest.json`, `public/sw.js`, `public/icon.svg` | پوسته CSS، manifest، service worker و آیکون نصب |

### ۱.۲ احراز هویت، پروفایل و نقش‌ها

| قابلیت | فایل‌های قدیمی | رفتار موجود |
|---|---|---|
| ثبت‌نام و ورود | `src/pages/AuthPage.tsx`, `src/lib/authService.ts` | ورود/ثبت‌نام ایمیلی، اعتبارسنجی ایمیل و رمز، پیام خطا |
| نشست کاربر | `src/auth/AuthProvider.tsx`, `src/auth/AuthContext.ts`, `src/auth/useAuth.ts` | نگهداری وضعیت نشست و پروفایل |
| پروفایل | `src/lib/profiles.ts` | نام، تلفن و نشان مدیر |
| نرمال‌سازی موبایل | `src/lib/phone.ts` | تبدیل و اعتبارسنجی شماره موبایل ایران |
| زبان | `src/i18n/*` | Context و Provider زبان فارسی/انگلیسی و قالب‌بندی اعداد |

پیاده‌سازی قدیمی به Supabase متکی است. این وابستگی نباید منتقل یا دوباره فعال شود. مقصد این قابلیت‌ها، احراز هویت و نقش‌های بومی Floot است. فیلد تلفن و تجربه تغییر زبان در نسخه Floot باید جداگانه ارزیابی و در صورت نیاز پیاده‌سازی شوند.

### ۱.۳ مدیریت پروژه‌ها

| قابلیت | فایل‌های قدیمی | رفتار موجود |
|---|---|---|
| فهرست پروژه‌های کاربر | `src/pages/DashboardPage.tsx`, `src/lib/projects.ts` | فهرست پروژه‌های ذخیره‌شده و وضعیت خالی/خطا |
| بازکردن پروژه | `DashboardPage.tsx`, `ProjectCard.tsx` | بازکردن پروژه در حالت ویرایش |
| کپی پروژه | `DashboardPage.tsx`, `ProjectCard.tsx` | ساخت پروژه جدید با نام کپی و مشخصات پروژه مبنا |
| حذف پروژه | `DashboardPage.tsx`, `ProjectCard.tsx` | تأیید حذف و حذف رکورد پروژه |
| مدیریت مالک | `DashboardPage.tsx`, `src/lib/profiles.ts` | نمایش نام مالک برای مدیر |
| ذخیره و ویرایش | `src/pages/DesignerPage.tsx`, `src/lib/projects.ts` | ایجاد، بازیابی و به‌روزرسانی پروژه |

در Floot، فهرست و ذخیره پروژه با endpointهای `projects_GET` و `projects_POST` و دسترسی مالک‌محور وجود دارد. اما در سورس فعلی endpoint حذف و صفحه داشبورد کامل با عملیات کپی/حذف/بازکردن وجود ندارد. این بخش یک شکاف واقعی و اولویت انتقال است.

### ۱.۴ طراح پارامتریک و کاتالوگ ورودی‌ها

| قابلیت | فایل‌های قدیمی | رفتار موجود |
|---|---|---|
| هفت دسته طراحی | `src/lib/elevatorCatalog.ts` | مسافربر، باربر، بیمارستانی، خانگی، خودروبر، صنعتی و پله‌برقی |
| تعریف فیلدهای هر دسته | `elevatorCatalog.ts` | نوع، واحد، حداقل/حداکثر، گام و مقدار پیش‌فرض |
| فرم مشخصات | `src/components/designer/SpecsForm.tsx` | فیلد عددی/انتخابی، نمایش خطا و تغییر دسته |
| گردش‌کار طراحی | `src/pages/DesignerPage.tsx` | ایجاد/ویرایش، نام‌گذاری، اعتبارسنجی ورودی و ذخیره پروژه |
| نقشه‌های مفهومی | `src/components/designer/ElevatorDrawing.tsx` | پلان و مقطع SVG برای آسانسور و نمای مفهومی پله‌برقی |
| گزارش و برآورد | `src/components/designer/EstimatesPanel.tsx` | خروجی محاسبات، هشدارها، فرض‌ها، مراحل و محدودیت‌ها |

کاتالوگ و فرم آسانسور در Floot به `LegacyLiftDesignerPanel` منتقل شده و از طریق `legacySpecsToLiftParameters` به پارامترهای CAD وصل می‌شود. دسته پله‌برقی در Floot مسیر مستقل `escalator-workspace` دارد. گزارش مفهومی و محدودیت‌ها نیز در پنل منتقل‌شده وجود دارد. بنابراین این قابلیت‌ها نباید دوباره از ابتدا ساخته شوند.

### ۱.۵ موتورهای محاسباتی و CAD قدیمی

| فایل | قابلیت | وضعیت نسبت به Floot |
|---|---|---|
| `src/lib/elevatorCalculations.ts` | اعتبارسنجی مشخصات، زمان حرکت با شتاب/سرعت ثابت، توان تخمینی، ظرفیت نظری، جرم وزنه تعادل، برآورد طناب و گزارش فرض‌ها/محدودیت‌ها | نسخه فعال تقریباً کپی خط‌به‌خط در `floot-app/helpers/elevatorCalculations.tsx` است؛ Floot مرجع باشد |
| `src/lib/elevatorCatalog.ts` | دسته‌ها و مشخصات هر دسته | هر ۲۱۹ خط با `floot-app/helpers/elevatorCatalog.tsx` یکسان است؛ فقط یک منبع باقی بماند |
| `src/lib/flootLiftDesignEngine.ts` | موتور برآورد اولیه آسانسور و کنترل ورودی‌ها | نسخه Floot در `liftDesignEngine.tsx` گسترده‌تر است و دسته‌ها و محاسبات بیشتری دارد؛ نسخه قدیمی منتقل نشود |
| `src/lib/flootLiftCadCore.ts` | مدل پاکتی مبتنی بر جعبه، قطعات اولیه، پلان/مقطع/ایزومتریک SVG و DXF ساده | در Floot با مدل مرکزی، `liftCadCore`، Viewport و OCCT جایگزین/گسترش یافته؛ نسخه قدیمی مرجع اجرایی نباشد |
| `src/pages/CadWorkspacePage.tsx` | ویرایش پاکت قطعات، افزودن قطعات کتابخانه، سه نما و DXF | قابلیت پایه در CAD Workspace جدید وجود دارد؛ موتور جدید به‌مراتب گسترده‌تر است |

نکته فنی: CAD قدیمی هندسه را عمدتاً با جعبه‌های محور-هم‌راستا و خروجی‌های SVG/DXF ساده نمایش می‌دهد؛ این معادل هندسه B-rep واقعی یا نقشه ساخت صنعتی نیست.

### ۱.۶ زبان و ترجمه

`src/i18n/translations.ts` فرهنگ فارسی/انگلیسی برنامه قدیمی است. در شاخه انتقال، فرهنگ به `floot-app/helpers/translations.ts` منتقل و Provider مشترک در `floot-app/helpers/i18n.tsx` ایجاد شده است. Provider در `GlobalContextProviders` نصب می‌شود، زبان در مرورگر نگهداری می‌شود و `lang/dir` سند با انتخاب زبان به‌روزرسانی می‌شود. کلیدهای ترجمه قدیمی و نگاشت متن‌های رابط جدید در یک لایه مشترک قرار دارند. انتخابگر زبان به Home، داشبورد، CAD، پله‌برقی، ورود/ثبت‌نام، بازنشانی رمز و صفحه مدیریت متصل شده است. پنل‌های اصلی CAD نیز به‌تدریج از همین hook استفاده می‌کنند؛ ترجمه همه پیام‌های پویای OCCT/هندسه و تمام زیرپنل‌های پیچیده هنوز نیازمند تکمیل است. فرهنگ فعلی فقط فارسی و انگلیسی است و انتقال ۳۱ زبان ادعا نمی‌شود.

### ۱.۷ فایل‌ها و وابستگی‌های زیرساختی

- `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `tailwind.config.js`, `postcss.config.js`: تنظیمات ساخت برنامه قدیمی؛ به برنامه Floot منتقل نمی‌شوند.
- `src/lib/supabase.ts` و چهار فایل `supabase/migrations/*.sql`: فقط تاریخچه وابستگی قدیمی‌اند؛ نباید در محیط فعال اجرا یا دوباره متصل شوند.
- `src/lib/projects.ts` و `src/lib/profiles.ts`: منطق داده قدیمی متکی به Supabase است؛ قابلیت معادل باید از endpointها و DB مدیریت‌شده Floot استفاده کند.
- `src/lib/view.ts`: نوع‌های مسیریابی قدیمی؛ در معماری صفحه/Route برنامه Floot جایگزین می‌شود.
- `src/vite-env.d.ts`, `src/main.tsx`, `index.html`: bootstrap و ورودی برنامه مستقل قدیمی؛ معادل runtime Floot نیستند.

## ۲. نگاشت قابلیت قدیمی به مقصد فعال Floot

| قابلیت قدیمی | مقصد در Floot | وضعیت انتقال | اقدام |
|---|---|---|---|
| HomePage و شروع طراحی | `floot-app/pages/_index.tsx` | منتقل شده در شاخه انتقال | صفحه شروع و مسیر انتخاب دسته به CAD/پله‌برقی اضافه شد؛ محتوای برند قدیمی باید در بازبینی نهایی تطبیق داده شود |
| NewProjectPage و CategoryCard | `pages/_index.tsx` + پارامتر `category` در CAD | منتقل شده در شاخه انتقال | انتخاب شش دسته آسانسور و پله‌برقی و مقداردهی فرم متناسب به مدل مرکزی وصل شد |
| SiteHeader / Footer / Logo | هدر صفحه اصلی و هدر دو محیط CAD | جزئی | لینک پروژه‌ها و مسیرهای اصلی اضافه شد؛ سربرگ/پابرگ کامل و زبان سراسری هنوز باقی است |
| AuthPage / AuthProvider | `endpoints/auth/*`, `User.tsx`, `useAuth.tsx`, `ProtectedRoute.tsx` | جایگزین شده با پیاده‌سازی بومی | Supabase قدیمی را منتقل نکنیم |
| Profile / role | `users`, نقش‌های admin/customer/partner و `pages/admin.tsx` | جایگزین شده؛ فیلد تلفن نیازمند تصمیم | نقش و دسترسی Floot مرجع؛ تلفن فقط در صورت نیاز محصول |
| LanguageProvider / translations | `helpers/translations.ts`, `helpers/i18n.tsx`, `GlobalContextProviders` و صفحات فعال Floot | منتقل شده در شاخه؛ پوشش ترجمه زیرپنل‌ها در حال تکمیل | تکمیل پیام‌های پویای CAD/OCCT و بازبینی پوشش همه زیرپنل‌ها |
| Dashboard list/open | `pages/projects.tsx`, `projects_GET` | منتقل شده در شاخه انتقال | فهرست مالک‌محور و بازکردن مستقیم مدل نسخه ۲ به صفحه درست متصل شد |
| Duplicate | `duplicateEngineeringProject` + `projects.tsx` | منتقل شده در شاخه انتقال | کپی عمیق با شناسه مستقل و revision تازه به مدل مرکزی اضافه شد |
| Delete | `projects_DELETE.ts` و `projects_DELETE.schema.ts` | منتقل شده در شاخه انتقال | حذف با احراز هویت و شرط مالکیت رکورد پیاده شد |
| Project persistence | `engineeringProjectModel.tsx`, `projects_GET/POST`, جدول `engineering_projects` | موجود | حفظ schemaVersion 2 و مدل مرکزی |
| Category catalog / SpecsForm | `elevatorCatalog.tsx`, `LegacyLiftDesignerPanel.tsx` | منتقل شده | نسخه قدیمی حذف/تکثیر نشود |
| Elevator calculation report | `elevatorCalculations.tsx`, `EngineeringAnalysisPanel.tsx`, `LegacyLiftDesignerPanel.tsx` | منتقل شده/تکمیل‌شده | محاسبات مشترک فقط در Floot نگهداری شود |
| Escalator calculation | `escalatorDesignEngine.tsx`, `escalator-workspace.tsx` | جایگزین پیشرفته‌تر | محاسبات ساده قدیمی را دوباره منتقل نکنیم |
| 2D plan/elevation/isometric | `engineeringProjectModel.tsx`, `liftCadCore.tsx`, `EngineeringViewport.tsx` | جایگزین شده | مسیر جدید مرجع |
| Legacy CAD envelope | `cadKernel.ts`, `occtFeatureExecutor.ts`, `EngineeringViewport.tsx` | جایگزین/گسترش یافته | از انتقال مدل جعبه‌ای قدیمی خودداری شود |
| STEP/BREP/IFC exchange | `cadInterchange.ts`, `CadInterchangePanel.tsx`, OCCT worker | در Floot توسعه‌یافته | ادامه روی موتور فعال |
| Admin user list | `pages/admin.tsx`, `endpoints/admin/*` | جایگزین شده | Supabase profiles منتقل نشوند |
| PWA install/offline | فقط `engineering-app/public/manifest.json`, `public/sw.js` و `engineering-app/index.html` | موجود در برنامه قدیمی؛ در Floot فعال/قابل اثبات نیست | عدم کپی مستقیم؛ ابتدا باید مسیر static assets، manifest، service worker و دامنه runtime Floot مشخص شود |
| Phone / profile | `floot-app/helpers/User.tsx`, جدول `users` و `auth/session_GET` | پروفایل پایه موجود؛ تلفن و صفحه ویرایش پروفایل موجود نیست | تصمیم محصول درباره شماره اختیاری/تأییدشده؛ سپس migration و endpoint امن خود-ویرایش بدون Supabase |

## ۳. موارد تکراری و منبع حقیقت

### تکرارهای تأییدشده با مقایسه سورس

1. `elevatorCatalog.ts` قدیمی و `elevatorCatalog.tsx` فعال: هر دو ۲۱۹ خط و تمام خطوط یکسان‌اند. منبع حقیقت فقط نسخه Floot باشد.
2. `elevatorCalculations.ts` قدیمی و `elevatorCalculations.tsx` فعال: هر دو ۴۷۲ خط‌اند؛ ۴۶۹ خط در موقعیت متناظر یکسان‌اند. تفاوت‌ها عمدتاً import و نوع کلید ترجمه/هشدار است. منبع حقیقت فقط Floot باشد.
3. `flootLiftDesignEngine.ts` قدیمی و `liftDesignEngine.tsx` فعال: نسخه فعال ۷۳ خط در برابر ۴۴ خط قدیمی است و ورودی‌ها/دسته‌های بیشتری را پوشش می‌دهد. نسخه قدیمی را ادغام مجدد نکنیم.
4. `flootLiftCadCore.ts` قدیمی و `liftCadCore.tsx` فعال: نسخه فعال ۱۱۹ خط در برابر ۸۲ خط قدیمی است و به مدل مرکزی/موتور جدید متصل است. مدل قدیمی جعبه‌ای منبع حقیقت نباشد.
5. مدل دسته/مشخصات آسانسور از `legacyDesign` به پارامترهای اصلی CAD با `legacySpecsToLiftParameters` تبدیل می‌شود. این تبدیل باید در یک محل باقی بماند؛ محاسبه همان ورودی‌ها در صفحه‌های متعدد تکرار نشود.

### معماری منبع حقیقت

- پروژه و نسخه: `EngineeringProjectModel`.
- پارامترها و فرمول‌های آسانسور: `liftDesignEngine.tsx` و `elevatorCalculations.tsx` در نقش‌های مشخص و بدون فرمول موازی.
- پارامترها و محاسبات پله‌برقی: `escalatorDesignEngine.tsx`.
- قطعات و هندسه: `EngineeringPart` و مشتقات `deriveEngineeringProject`.
- Sketch/constraints/joints/assembly/features: فیلدهای همان مدل مرکزی.
- ذخیره‌سازی: Floot endpoints و جدول `engineering_projects`.
- احراز هویت و نقش: کاربران و نشست‌های Floot.

## ۴. شکاف‌های واقعی اولویت‌دار

1. داشبورد پروژه‌ها با فهرست، بازکردن مستقیم، کپی و حذف امن.
2. بارگذاری پروژه از داشبورد با شناسه پروژه و حفظ نوع آسانسور/پله‌برقی.
3. انتخابگر یکپارچه ایجاد پروژه برای آسانسور و پله‌برقی.
4. تکمیل ترجمه زیرپنل‌های پیچیده CAD، پیام‌های پویای OCCT/هندسه و نام‌های کتابخانه‌ای که هنوز fallback فارسی دارند.
5. تصمیم محصول درباره شماره تلفن پروفایل؛ در صورت تصویب، migration و endpoint خود-ویرایش محدود به مالک طراحی شود.
6. تعیین تکلیف PWA فقط پس از تأیید مسیر استقرار و پشتیبانی static assets در runtime Floot.
7. مقایسه محتوای HomePage/برند با سایت عمومی ریشه و جلوگیری از دو صفحه اصلی رقیب.

## ۵. ترتیب اجرای انتقال

- مرحله A: ثبت ممیزی و ماتریس نگاشت در همین سند.
- مرحله B: انتقال داشبورد پروژه‌ها و عملیات کپی/حذف به endpointهای Floot؛ بازکردن پروژه باید مدل مرکزی نسخه ۲ را بازیابی کند.
- مرحله C: تکمیل انتخابگر نوع پروژه و جریان شروع آسانسور/پله‌برقی.
- مرحله D: معماری i18n مرکزی و اتصال صفحات اصلی، احراز هویت، مدیریت و پنل‌های مهندسی؛ تکمیل پوشش باقیمانده همچنان باز است.
- مرحله E: تعیین تکلیف PWA و تلفن پروفایل بر اساس محدودیت‌های runtime و نیاز محصول؛ سپس بازبینی محتوای عمومی.
- مرحله F: بازبینی نهایی فایل‌به‌فایل و اعلام صریح پایان مهاجرت؛ تا آن زمان `engineering-app/` حفظ می‌شود.

## ۶. محدودیت اعتبار این ممیزی

این سند بر اساس فهرست ۶۵ مسیر داخل `engineering-app/` و محتوای سورس مرتبط، و مقایسه مسیرهای متناظر در `floot-app/` تهیه شده است. تست، Build، اجرای مرورگر، مهاجرت داده یا بررسی runtime انجام نشده است. وضعیت «موجود» به معنی وجود کد/اتصال در سورس است، نه تأیید عملکرد عملیاتی.


## ۷. به‌روزرسانی وضعیت انتقال زبان، PWA و پروفایل — ۲۰۲۶-۱۲-۱۱

### زبان
- فرهنگ `fa/en` از برنامه قدیمی به `floot-app/helpers/translations.ts` منتقل شد.
- `floot-app/helpers/i18n.tsx` شامل `LanguageProvider`، hook مشترک، قالب‌بندی locale و کنترل تغییر زبان است.
- Provider در `components/_globalContextProviders.tsx` نصب شده است.
- صفحه‌های Home، Projects، CAD، Escalator، Login، Admin و فرم‌های ورود/ثبت‌نام/بازنشانی رمز به سیستم مشترک وصل شده‌اند.
- تعدادی از پنل‌های CAD و مهندسی نیز به hook مشترک متصل شده‌اند. پوشش کامل `CadAdvancedTools`، `CadInterchangePanel` و تمام پیام‌های runtime/نام‌های کتابخانه هنوز نهایی نیست؛ بنابراین این مرحله از نظر معماری انجام شده، اما QA ترجمه کامل هنوز باز است.
- زبان‌های موجود در این انتقال فقط فارسی و انگلیسی هستند.

### PWA
- manifest، service worker و ثبت service worker فقط در `engineering-app/` قدیمی وجود دارند.
- در ساختار `floot-app/` فایل manifest یا service worker مستقل پیدا نشد و این برنامه یک پروژه Vite مستقل با پوشه public قابل استقرار نیست.
- کپی‌کردن service worker قدیمی به ریشه یا Floot بدون تعیین مسیرهای static و دامنه می‌تواند cache اشتباه یا تداخل ایجاد کند؛ پس PWA به‌صورت آگاهانه منتقل نشد.
- تصمیم فعلی: PWA تا تأیید مسیر استقرار و پشتیبانی فایل‌های static در runtime Floot معلق بماند.

### پروفایل
- مدل کاربر فعال Floot شامل `id`, `email`, `displayName`, `avatarUrl` و `role` است.
- جدول `users` و endpoint نشست همین فیلدها را پوشش می‌دهند؛ صفحه خودخدمتی برای ویرایش پروفایل و فیلد تلفن در مدل فعلی وجود ندارد.
- شماره تلفن فقط در مدل قدیمی Supabase بوده و نباید کد یا schema قدیمی Supabase دوباره فعال شود.
- تصمیم فعلی: داده پروفایل پایه Floot مرجع بماند؛ شماره تلفن تا تعیین نیاز محصول، هدف استفاده و اینکه صرفاً اختیاری است یا باید تأیید شود، به schema فعال اضافه نشود. در صورت تصویب، باید migration و endpoint محدود به مالک با اعتبارسنجی مناسب طراحی شود.

### محدودیت اعتبار
این به‌روزرسانی فقط بر اساس خواندن و ویرایش سورس و diff شاخه انجام شده است. هیچ تست، Build، CI، اجرای مرورگر، مهاجرت دیتابیس یا آزمون اجرایی انجام نشده است.
