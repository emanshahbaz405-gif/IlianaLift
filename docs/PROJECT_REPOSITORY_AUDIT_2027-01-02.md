# ممیزی کلی مخزن IlianaLift — 2027-01-02

## دامنه و روش ممیزی

- مخزن مرجع: `emanshahbaz405-gif/IlianaLift`
- شاخه مرجع: `main`
- کامیت مبنای ممیزی: `8afacb7af13b078d360b5ae5e4bb5e7931afa8a5`
- هیچ شاخه‌ای در این ممیزی حذف نشده و هیچ شاخه‌ای Merge نشده است.
- بررسی روی وضعیت واقعی GitHub، مقایسه شاخه‌ها با main، فایل‌های کلیدی Frontend/Worker/CAD، آزمون‌ها، مستندات و منابع فنی عمومی انجام شد.
- این سند ممیزی مسیرهای پرریسک و فایل‌های کلیدی است؛ به‌دلیل نبود امکان clone شبکه‌ای در محیط ممیزی، ادعای خواندن خط‌به‌خط تمام فایل‌های مخزن مطرح نمی‌شود. فایل‌های کامل و مسیرهای اصلی با GitHub API بررسی شدند؛ ممیزی عمیق باقی‌مانده باید به تفکیک زیرسیستم ادامه یابد.

## نتیجه آزمون‌های آخرین کامیت

کامیت `8afacb7...` پس از اصلاح سه assertion قدیمی در آزمون C-13T:

| Workflow | Run | نتیجه |
|---|---:|---|
| IlianaLift project core quality | 53284733103 | موفق |
| IlianaLift CI | 53284733154 | موفق |
| OCCT exact contact smoke test | 53284733209 | موفق |
| OCCT WebAssembly integration | 53284733148 | موفق |

جزئیات IlianaLift CI:
- ESLint: موفق
- TypeScript: موفق
- ممیزی وابستگی‌های Production: صفر آسیب‌پذیری گزارش‌شده در npm audit
- آزمون‌ها: 34 فایل، 355 آزمون موفق
- Production build validation: موفق

این نتیجه فقط به commit بالا مربوط است. CI، صحت مهندسی، نصب میدانی، صحت داده‌های سازنده یا وضعیت Production را تأیید نمی‌کند.

## ممیزی شاخه‌های Git

در زمان ممیزی 19 شاخه غیر از main وجود داشت. هیچ Pull Request بازی برای این مخزن در فهرست جست‌وجوشده وجود نداشت. همه شاخه‌ها نسبت به main عقب‌مانده و واگرا بودند؛ بنابراین Merge مستقیم یا Merge کامل آن‌ها توصیه نمی‌شود.

| شاخه | کامیت منحصربه‌فرد نسبت به main | تعیین تکلیف |
|---|---:|---|
| `content/about-company-identity-20261215` | 1 | صفحه About در main نسخه جدیدتر و کامل‌تر دارد؛ حذف پس از تأیید مالک |
| `design/enterprise-site-refresh-20261214` | 9 | Header/Footer/BottomNavigation/HomePage در main نسخه‌های جدیدتر دارند؛ حذف پس از تأیید |
| `feat/about-social-contacts` | 2 | Logo و About در main تکامل یافته‌اند؛ حذف پس از تأیید |
| `feat/login-phone-email-password-visibility-20261214` | 6 | AuthPage فعلی main شامل ورود تلفنی و نمایش/مخفی‌کردن رمز است؛ حذف پس از تأیید |
| `feat/partner-and-consultation-workflow-20261214` | 22 | migration 0009 و PartnerWorkflowPanel با main یکسان‌اند؛ سایر مسیرها در main توسعه یافته‌اند؛ حذف پس از تأیید |
| `feat/partner-project-access` | 1 | migration 0008 در main یکسان است؛ منطق API در Worker فعلی و UI تخصیص در PartnerWorkflowPanel/AdminEngineeringProjects جایگزین شده؛ حذف پس از تأیید |
| `feat/separate-pages` | 1 | صفحات مستقل در main موجود و تکامل‌یافته‌اند؛ حذف پس از تأیید |
| `feat/site-pages` | 2 | صفحات و گردش‌کارهای سایت در main موجودند؛ حذف پس از تأیید |
| `feat/stage-2-cad-d1-persistence` | 45 | persistence، store، tests و Workbench در main نسخه‌های بزرگ‌تر/جدیدتر دارند؛ حذف پس از تأیید |
| `fix/auth-cors-apex-origin-20261214` | 5 | کد Worker فعلی main شامل allowlist دامنه apex/www است؛ حذف پس از تأیید |
| `fix/cloudflare-worker-previews-config` | 1 | فایل wrangler.jsonc دقیقاً با main یکسان است؛ حذف پس از تأیید |
| `fix/password-eye-position-20261214` | 1 | AuthPage فعلی main نسخه جدیدتر و کنترل نمایش رمز را دارد؛ حذف پس از تأیید |
| `integrate/pr33-pages-main-20261215` | 12 | صفحات و navigation در main حاضرند؛ حذف پس از تأیید |
| `integration/pr20-selective-stage5-20261214` | 22 | Feature Graph و CAD kernel در main نسخه‌های توسعه‌یافته‌تر دارند؛ حذف پس از تأیید |
| `security/vite-audit-cad-splitting-20261214` | 29 | lockfile و workflow شاخه قدیمی‌ترند؛ main ممیزی npm و CI جاری دارد؛ حذف پس از تأیید |
| `stage-1/architecture-and-ci` | 18 | baseline معماری و CI در main جایگزین شده‌اند؛ حذف پس از تأیید |
| `stage-4/escalator-wizard-20261212` | 9 | EscalatorWizard، escalatorDesignEngine و validation در فایل‌های مقایسه‌شده دقیقاً با main یکسان‌اند؛ حذف پس از تأیید |
| `stage-5-sketch-solver-curves-20261212` | 47 | solver، tests و docs در main نسخه‌های تکامل‌یافته دارند؛ حذف پس از تأیید |
| `stage-5d-multi-select-group-transform-20261212` | 65 | cadAdvanced و regression tests در main گسترده‌ترند؛ حذف پس از تأیید |

### تصمیم شاخه‌ها

- هیچ‌یک از 19 شاخه برای Merge مستقیم مناسب تشخیص داده نشد.
- فایل‌های کلیدی و قابلیت‌های شاخص شاخه‌های بزرگ Stage 2/4/5/5d در main موجود یا با نسخه جدیدتر جایگزین شده‌اند.
- تمام 19 شاخه «نامزد حذف پس از تأیید مالک» هستند؛ این ممیزی آن‌ها را حذف نکرده است.
- قبل از حذف، فهرست commitهای منحصربه‌فرد و هر فایل باقی‌مانده‌ای که خارج از مسیرهای مقایسه‌شده است باید در یک دور نهایی بررسی شود. اگر شاخه‌ای محتوای تازه‌ای داشت، فقط همان فایل/تغییر به main منتقل شود؛ کل شاخه Merge نشود.

## وضعیت فعلی زیرسیستم‌ها

### Backend و گردش‌کار تجاری
در سورس Worker مسیرهای متعددی برای احراز هویت، نشست، Google OAuth، OTP تلفن، مشاوره، پیام‌های عمومی، کاتالوگ قیمت، quote request، partner registration/approval، پروژه‌ها، price inquiry، quotation، order، after-sales و engineering project snapshots وجود دارد. نقش‌ها و کنترل‌های owner/partner نیز در سورس پیاده‌سازی شده‌اند.

**نقص اصلی مستندات:** README و ARCHITECTURE و بخش‌هایی از ROADMAP هنوز وضعیت قدیمی «فقط is_admin و فقط CRUD ساده پروژه» را بیان می‌کنند. این مستندات باید با کد فعلی هماهنگ شوند.

**گیت‌های عملیاتی باقی‌مانده:** اجرای migrationهای D1 روی محیط هدف، آزمون end-to-end با حساب‌های customer/partner/admin، کنترل مجوز هر مسیر، بازیابی نشست/OTP، ارسال واقعی پیامک/ایمیل، و بررسی داده/وضعیت واقعی Preview/Production. وجود route در سورس به معنی فعال بودن provider یا اجرای migration در Production نیست.

### مدل مرکزی و CAD
- مدل مرکزی پارامتریک پروژه و propagation پارامترها موجود است.
- Feature graph، sketch solver، assembly/joint/motion، collision checks، drawing SVG و CAD interchange پیاده‌سازی شده‌اند.
- OCCT WebAssembly روی نسخه `occt-wasm@5.27.0` در CI آزمون شده است.
- نتیجه OCCT موفق، همه Featureهای ممکن یا هندسه‌های پروژه واقعی را تأیید نمی‌کند.
- نیازمند تکمیل آزمون‌های مرجع برای Feature rebuild زنجیره‌ای، persistent topology در split/merge/ambiguous، Boolean/Fillet/Shell/Loft/Sweep، STEP/XCAF round-trip و collision واقعی B-rep هستیم.

### آسانسور
- محاسبات کشش و داده مرجع Montanari MGV25M Rev11 در کاتالوگ ثبت شده‌اند.
- هنوز مسیر واقعی طناب، groove profile سازنده، نسبت/بازده drivetrain، inertia کامل، brake data، bending fatigue و سناریوهای توقف اضطراری به‌طور کامل sign-off نشده‌اند.
- جک Hydronic MINI 80x5 فقط در سطح بازسازی ناقص/حرکتی است؛ رزوه/آب‌بندی/مختصات پورت پایین، اتصال شیلنگ، seal و جزئیات نصب باید از نقشه رسمی تأیید شوند.

### پله‌برقی و زنجیر
- Wizard و برآورد هندسی مفهومی موجودند؛ این محاسبات نقشه ساخت نیستند.
- C-13T: pitch=68.4 mm، d1 max=32 mm، b1=20.6 mm، d2 max=14.29 mm، L max=45 mm، Lc max=50.85 mm، h2 max=38.5 mm، plate thickness=4.8 mm، Le=410.4 mm (شش گام) در منابع عمومی Donghua/PTI دیده می‌شود.
- مدل فعلی فقط pin maximum-envelope و chain pitch-line/return loop را نشان می‌دهد. Roller width، plate contour/hole positions، bush fit details، step axle/attachment و exact sprocket tooth geometry هنوز از منبع منطبق تأیید نشده‌اند.
- زنجیر C-13T نباید با زنجیرهای استاندارد ISO 606 یا مدل‌های دیگر به‌صورت هندسی interchangeable فرض شود.
- برای تکیه‌گاه‌ها، truss، shafts و bearings، ابعاد سازه/پروفیل، اتصال‌ها، بارها، material grade، shaft steps/keyways، bearing model/fits و support spans لازم‌اند.

### نقشه‌ها و BOM
- نقشه‌های پارامتریک و مرجع/مفهومی، و chain-loop view موجودند.
- نقشه ساخت/نصب کامل، نقشه مقطع خرپا، جزئیات shaft/bearing، attachment و sprocket، GD&T معتبر و clearance proof کامل هنوز آماده نیستند.
- BOM اکنون وضعیت و منشأ هندسه را تفکیک می‌کند؛ تا وقتی قطعه B-rep/ابعاد ساخت/ماده/چگالی/سازنده/قیمت تأیید نشده، BOM خرید/ساخت قطعی نیست.

## ترتیب پیشنهادی مراحل باقی‌مانده

1. **تثبیت baseline:** README/ARCHITECTURE/ROADMAP را با وضعیت فعلی Worker و CAD همگام کنیم؛ migrationها و وضعیت واقعی Preview/Production را جداگانه ثبت کنیم.
2. **ممیزی امنیت و Backend:** route-by-route authz tests، D1 migration inventory، OTP/email provider، project ownership و partner assignment را end-to-end تأیید کنیم.
3. **CAD core acceptance:** Feature graph و solver را با fixtureهای مرجع، rollback، persistent topology، STEP/XCAF و B-rep collision تکمیل کنیم.
4. **C-13T geometry:** از Donghua یا سازنده جایگزین، roller axial width، plate profile، bush details، attachment/axle و sprocket drawing منطبق دریافت کنیم؛ در نبود منبع، blocker را ثبت کنیم و قطعه ساختنی نسازیم.
5. **پله‌برقی assembly:** دو زنجیر matched، step axle/attachment، drive/idler sprockets، shafts/bearings، guide rail section، tensioner و truss را از یک یا چند نقشه مستند مدل کنیم؛ تفاوت مدل‌ها و interfaceها را حفظ کنیم.
6. **تحلیل و motion:** joint/motion، full-loop simulation، swept interference و exact B-rep contact/clearance را روی assembly واقعی اجرا کنیم.
7. **نقشه و BOM:** plan/elevation/sections، shaft/bearing details، assembly drawing، dimensions/tolerances، title block/revision و BOM با source/part number/material/mass را تولید کنیم.
8. **آسانسور:** گیت‌های باقی‌مانده traction و hydraulic port/hose را با datasheet رسمی تکمیل کنیم.
9. **پذیرش نهایی:** regression، CI، security, performance، browser/mobile، operational staging و بازبینی مهندسی مستقل؛ سپس فقط با مجوز مالک درباره APK/Production تصمیم بگیریم.

## محدودیت دانلود منابع
منابع PDF عمومی در سند `ESCALATOR_REFERENCE_LIBRARY_2027-01-02.md` ثبت شده‌اند. تلاش برای ذخیره باینری PDF در محیط اجرایی انجام شد اما اتصال خروجی به میزبان‌های خارجی از محیط اجرا برقرار نشد؛ بنابراین فایل‌های PDF به مخزن commit نشده‌اند و لینک مستقیم ناشر برای دریافت دستی ثبت شده است.
