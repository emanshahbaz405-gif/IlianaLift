# ممیزی هندسه سازنده و مسیر لوله‌کشی هیدرولیک — 2026-12-23

## دامنه

این ثبت، مبنای تبدیل پاکت‌های فعلی هیدرولیک به قطعات سه‌بعدی قابل‌ردیابی و تعریف مسیر لوله است. این سند به‌تنهایی هندسه CAD، تأییدیه ساخت یا تأیید ایمنی ایجاد نمی‌کند.

## وضعیت مبنا در main

- مرجع: `engineering-app/src/engineering/liftCadCore.tsx`
- مدل مرکزی: `engineering-app/src/engineering/liftDesignEngine.tsx`
- کاتالوگ: `engineering-app/src/engineering/manufacturerReferenceCatalog.ts`
- در حال حاضر جک و پاوریونیت به‌صورت پاکت حجمی نمایش داده می‌شوند.
- مسیر لوله هیدرولیک در `LiftCadModel.paths` هنوز تعریف نشده است؛ نوع فعلی `CadPath` فقط طناب کششی را پوشش می‌دهد.
- کنترل تداخل فعلی پاکت‌محور است؛ تماس واقعی اتصالات، پورت‌ها، زانویی‌ها و شیلنگ را نمی‌سنجد.

## منبع رسمی جک Hydronic MINI

سند: **HL 10.01, Rev.08, Date 03-23**  
منبع رسمی: https://hydroniclift.it/wp-content/uploads/2023/03/10-HOME-LIFT-COMPONENTS.pdf

### داده‌های صریح مدل 80x5

| مشخصه | مقدار | کاربرد |
|---|---:|---|
| قطر Ram (d) | 80 mm | قطر پیستون/رام |
| ضخامت Ram (e) | 5 mm | ضخامت دیواره رام |
| سطح مؤثر Ram (A) | 5027 mm² | کنترل محاسبات فشار |
| قطر بدنه سیلندر (D) | 100 mm | قطر بیرونی بدنه اصلی |
| ضخامت بدنه سیلندر (e_cyl) | 5 mm | ضخامت اعلام‌شده |
| قطر مشخصه سر/هد (d2) | 110 mm | قطر مرجع هد؛ جزئیات کامل پروفیل نیازمند نقشه/مدل تکمیلی |
| ابعاد صفحه پایه (A×B) | 300×160 mm | صفحه پایه |
| فاصله سوراخ‌ها (C×E) | 250×110 mm | الگوی سوراخ‌های صفحه |
| قطر سوراخ‌ها (F) | 22 mm | چهار سوراخ نصب |
| ضخامت صفحه پایه | 20 mm | ضخامت اعلام‌شده در نقشه |
| سوراخ مرکزی صفحه | Ø25 mm | سوراخ مرکزی |
| ارتفاع بخش هد | 147 mm | بعد نقشه‌ای |
| کورس کلی نقشه | Stroke + 235 mm | طول کلی وابسته به کورس به‌علاوه 235 mm |
| رزوه بالای رام | M30 | اتصال بالایی |
| فشار استاتیک حداکثر | 5 MPa | حد اعلام‌شده سازنده |
| کورس میرایی | 35 mm | مشخصه عملکردی |

نکته: در جدول سازنده برای مدل 80x5 مقدار d3 خالی است؛ مقدار d3 مدل‌های 80x7.5 و 80x12 برابر 110 mm است. این مقدار نباید به مدل 80x5 تعمیم داده شود.

### آنچه می‌توان بازسازی کرد

- محور و سطوح استوانه‌ای اصلی رام و بدنه بر اساس قطرهای مستند.
- صفحه پایه مستطیلی با سوراخ مرکزی و چهار سوراخ نصب بر اساس ابعاد مستند.
- هد فقط تا سطحی که ابعاد نقشه صریحاً تعیین کرده است.
- طول کلی وابسته به کورس با رابطه درج‌شده در نقشه.

### آنچه هنوز نباید قطعی مدل شود

- جزئیات داخلی آب‌بندها، بوش‌ها، پیستون، اتصالات و رزوه‌های غیر از M30.
- شکل دقیق اتصال پایین و پورت هیدرولیک مدل 80x5، چون d3 در جدول خالی است.
- تلرانس‌ها، شعاع‌ها و جزئیات غیرقابل‌خواندن/اعلام‌نشده.
- هندسه توپولوژیک نهایی B-rep یا فایل STEP سازنده.

بنابراین بازسازی از روی نقشه باید با وضعیت **drawing-reconstructed / dimensions-partial** ثبت شود، نه native manufacturer CAD یا exact certified geometry.

### فهرست منابع هیدرولیکِ موجود و بررسی‌شده در پروژه — 2026-12-31

این منابع قبلاً در آرشیو/مستندات پروژه ثبت یا در دسترس عمومی بررسی شده‌اند؛ برای ادامه کار درخواست بارگذاری مجدد آن‌ها از کاربر نکنید.

| منبع | محل/صفحه مرتبط | داده قابل استفاده | مرز استفاده |
|---|---|---|---|
| Hydronic HL 10.01 Rev.08 — MINI jacks | کاتالوگ رسمی [10-HOME-LIFT-COMPONENTS.pdf](https://hydroniclift.it/wp-content/uploads/2023/03/10-HOME-LIFT-COMPONENTS.pdf)، صفحه چاپی 1 | ابعاد MINI 80×5، رام/سیلندر، صفحه پایه، فشار استاتیک و نقشه کلی اتصال پایین | d3 برای 80×5 خالی است؛ رزوه، آب‌بندی، قطر مجرا، مختصات و جهت پورت منتشر نشده‌اند |
| Hydronic HL 10.02 Rev.D — MHY4 power unit | همان کاتالوگ، صفحه پاوریونیت | بازه دبی 8–35 L/min، توان موتور و گزینه‌های اتصال خروجی پاوریونیت M30×2/BSP | اتصال پاوریونیت، پورت جک نیست؛ به MINI منتقل نشود |
| Hydronic HL 04.06 Rev.D — hose selection | [4-SPARE-PARTS-AND-COMPONENTS.pdf](https://hydroniclift.it/wp-content/uploads/2023/04/4-SPARE-PARTS-AND-COMPONENTS.pdf)، صفحه HL 04.06 | خانواده شیلنگ، محدوده‌های فشار/ترکیدگی، شعاع خمش و fittingهای cylindrical BSP | جدول انتخاب از 50 L/min آغاز می‌شود؛ برای MHY4 با 8–35 L/min انتخاب مستقیم محسوب نمی‌شود |
| Hydronic HL 04.07-1/8 و HL 04.07-7/8 | همان PDF، صفحات شماره‌گذاری‌شده HL 04.07 | کدهای rupture valve و روش نصب FULL RANGE/TRA200 | نقشه نصب rupture valve است، نه نقشه پورت فشار MINI 80×5 |
| Hydronic HL 04.07-8/8 | همان PDF | اتصال همگام‌سازی جک دوبل با لوله مسی تا 10 m | رابط پایین MINI را تعریف نمی‌کند |
| KLEEMANN KZA 80×5 | [کاتالوگ عمومی، PDF ص.85 / چاپی ص.83](https://liftlift.ru/images/tovar/katalog_08.pdf#page=85) | پاکت سیلندر و آرایش پورت جانبی برای مقایسه | سیلندر و رابط متفاوت؛ هیچ رزوه/مختصاتی به Hydronic منتقل نشود |
| GMV 1001 SL 80×5 Rev.02 | [نقشه رسمی 03.031.EN](https://www.gmv.it/TECAREA/Oleo/CT/DOC-03/03_031-02-EN.pdf) | ابعاد کلی و برچسب‌های FIN/FRR/AIR | رزوه، آب‌بندی و مختصات دقیق پورت‌ها کامل dimension نشده‌اند |
| Gates G2 / EN 853 2SN | [Gates G2](https://www.gates.com/gb/en/fluid-power/hydraulic-hose-and-couplings/wire-braid-hose-couplings-and-assemblies.p.4657-000000-000013.html) | گزینه‌های DN10/DN12 و couplingهای تأییدشده همان خانواده | کاندید مقایسه؛ assembly نهایی انتخاب نشده |
| Parker 301SN | [Parker CAT 4400](https://www.parker.com/content/dam/Parker-com/Literature/Polymer-Hose-Division-Europe/Catalogs/4400_Rubber-Hydraulic/Parker-Hydraulic-Hoses--Fittings-and-Equipment-Catalogue-CAT_4400_UK.pdf) | گزینه‌های DN10/DN12 و سری fittingهای مربوط به همان خانواده | کاندید مستقل؛ با اتصالات Gates مخلوط نشود |
| Conforti / AHP Merkle / Hidroteknik | بخش‌های 1 تا 3 همین سند | مسیرهای عمومی CAD برای سیلندرهای صنعتی | مدل آسانسوری Hydronic نیستند؛ STEP پیکربندی‌شده‌ای وارد پروژه نشده است |

**قاعده ادامه کار:** این فهرست، منابع موجود را مشخص می‌کند. فقط مدرک دقیقِ مفقود برای MINI 80×5 عبارت است از نقشه/تأیید سازنده برای interface پورت پایین و اتصال شیلنگ منطبق با همان پورت. نبود این جزئیات به معنی نبود کاتالوگ‌های فوق نیست و نباید باعث درخواست دوباره فایل‌های موجود شود.

## منبع رسمی Blain PU60 و تعارض نسخه

صفحه رسمی محصول: https://blain.de/products/hydraulic-elevator-power-units/  
بروشور رسمی: https://blain.de/wp-content/uploads/2025/03/PU-Brochure-2.0.pdf

در صفحه رسمی محصول، PU60 با ابعاد 630×400×700 mm درج شده است؛ در بروشور رسمی 2025، اندازه PU60 برابر 600×400×700 mm آمده است. تا زمان تأیید پیکربندی و بازنگری جاری از Blain، هیچ‌یک نباید بدون قید به‌عنوان ابعاد قطعه انتخاب‌شده قطعی شود. همچنین هیچ‌کدام از این ابعاد، محل دقیق موتور، پمپ، شیر، مخزن، پورت‌ها یا اتصالات را به‌تنهایی تعیین نمی‌کنند.

نتیجه:
- پاکت فعلی PU60 باید با هشدار اختلاف نسخه حفظ شود.
- ساخت اجزای داخلی از روی تصویر تبلیغاتی یا حدس ممنوع است.
- برای هندسه قابل‌استفاده در تداخل، نقشه اندازه‌گذاری‌شده همان پیکربندی یا فایل STEP/IGES رسمی لازم است.

## مرجع مکمل برای پاوریونیت Hydronic

در همان PDF رسمی Hydronic، نقشه‌های اندازه‌گذاری‌شده پاوریونیت‌های MHY2 و MHY4 موجود است:
- MHY4: ابعاد پایه 600×300 mm و ارتفاع کلی 640 mm؛ سند HL 10.02 Rev:D, 09-15.
- MHY2: ابعاد پایه 500×260 mm و ارتفاع کلی 575 mm؛ سند HL 10.02 Rev:D, 09-15.
- اتصالات شیلنگ در نقشه با گزینه‌های M30×2 male، BSP 1/2 و BSP 3/4 نشان داده شده‌اند.

این خانواده با Blain PU60 یکی نیست و نباید بی‌اجازه یا بدون انتخاب مدل به‌جای آن در پروژه جایگزین شود. نقشه‌های Hydronic برای ایجاد گزینه مستقل آینده قابل استفاده‌اند، مشروط به تطبیق نسخه جاری.

## قرارداد داده برای مسیر لوله‌کشی

پیاده‌سازی مسیر باید نوع مستقلی از مسیر CAD برای لوله/شیلنگ هیدرولیک تعریف کند و حداقل این داده‌ها را داشته باشد:

- شناسه مسیر و شناسه پروژه/مدل مرکزی.
- شناسه قطعه مبدأ و مقصد و شناسه پورت واقعی هر دو سر.
- نوع خط: pressure / return / drain / pilot؛ فقط در صورت وجود در مدار تأییدشده.
- قطر داخلی و خارجی، جنس/سری شیلنگ یا لوله، فشار کاری و حداقل شعاع خم؛ همه با مرجع سازنده.
- نقاط مسیر سه‌بعدی و نوع اتصال هر رأس (مستقیم، زانویی، سه‌راهی یا اتصال انعطاف‌پذیر).
- وضعیت شواهد: manufacturer-CAD، drawing-reconstructed یا preliminary.
- منبع، شماره سند، بازنگری، تاریخ و تلرانس‌های در دسترس.

قطر داخلی به‌تنهایی برای تعیین قطر بیرونی، شعاع خم یا فشار مجاز کافی نیست. این مقادیر نباید از روی قطر داخلی حدس زده شوند.

## الزامات کنترل تداخل

1. لوله/شیلنگ به‌صورت حجم swept حول مسیر مرکز تعریف شود؛ صرف برخورد خط مرکزی با AABB برای اعلام نتیجه دقیق کافی نیست.
2. شعاع خم، اتصال‌ها، فضای نصب، لرزش و حرکت احتمالی در مدل لحاظ شود.
3. تماس لوله با پورت مقصد و اتصال‌های طراحی‌شده، تماس عمدی و مجاز است؛ اما تماس با بدنه کابین، ریل، سازه، لبه‌های تیز یا قطعه نامرتبط باید گزارش شود.
4. تماس عمدی باید با رابطه اتصال صریح در مدل مشخص شود؛ حذف کلی برخورد با جک یا پاوریونیت مجاز نیست.
5. برای هندسه B-rep، آزمون فاصله/تداخل دقیق OCCT و آزمون‌های پاکت‌محور به‌عنوان fallback جداگانه گزارش شوند.
6. نتیجه باید نوع آزمون و سطح اطمینان را نمایش دهد: exact B-rep، drawing-derived solid یا preliminary envelope.

## ترتیب پیاده‌سازی بعدی

1. افزودن schema مسیرهای هیدرولیک به مدل مرکزی و ذخیره‌سازی CAD؛ بدون تغییر مسیر طناب کششی.
2. ایجاد پورت‌های صریح برای جک، شیر و پاوریونیت فقط از روی نقشه مستند.
3. بازسازی پارامتریک قطعات Hydronic MINI 80x5 از ابعاد نقشه و علامت‌گذاری آن‌ها به‌عنوان drawing-reconstructed.
4. دریافت/تطبیق فایل CAD یا نقشه پیکربندی‌شده Blain PU60؛ تا آن زمان پاکت آن preliminary باقی بماند.
5. تعریف مسیر pressure/return بر اساس نقشه مدار واقعی و مشخصات لوله/شیلنگ انتخاب‌شده؛ بدون مسیر پیش‌فرض ساختگی.
6. افزودن swept-volume و کنترل تداخل OCCT با تشخیص تماس‌های عمدی از طریق شناسه پورت/اتصال.
7. افزودن آزمون‌های رگرسیون برای مسیر مستقیم، خم، اتصال مجاز، برخورد واقعی و تغییر پارامتر مرکزی.
8. اجرای CI پس از تکمیل پیاده‌سازی؛ آزمون سبز به‌تنهایی تأیید مهندسی یا انطباق استاندارد نیست.

## شروط پذیرش مرحله

- هیچ بعد یا شماره قطعه بدون سند رسمی وارد مدل نشود.
- هندسه بازسازی‌شده از نقشه با هندسه native CAD اشتباه گرفته نشود.
- همه پورت‌ها و مسیرها به مدل مرکزی و revision پروژه متصل باشند.
- تغییر قطر، کورس، محل جک یا محل پاوریونیت، مسیر و گزارش تداخل را دوباره محاسبه کند.
- تماس عمدی اتصال‌ها از برخورد واقعی تفکیک شود.
- هر مسیر فاقد قطر خارجی، شعاع خم، فشار کاری یا منبع معتبر با وضعیت ناقص/مقدماتی نمایش داده شود.


## Current implementation addendum — 2026-12-31

The implementation notes above describe the 2026-12-23 baseline. The hydraulic route model has since been implemented; the following supersedes the earlier "route schema not defined" status:
1. `LiftCadModel` includes `hydraulicPipeRoutes` and `hydraulicPortReferences`.
2. `EngineeringProjectModel` persists hose routes with source configuration keys and revision tracking. Manufacturer-backed routes require supplier/part number, specification reference/revision, rated working pressure, design flow and the supplier's allowed flow range.
3. `validateHydraulicPipeRoute` checks endpoint ports, source evidence, dimensions, minimum bend radius, pressure and flow range.
4. `liftCadCore.tsx` checks route collisions with equipment and other hose routes.
5. `synchronizeHydraulicHoseSweepFeatures` generates a circular-profile outer-envelope sweep solid for a valid route; the fluid bore is not included in the collision solid.

The route implementation is present and the unit tests pass, but the selected MINI 80×5 system still has no verified lower-port thread, seal, bore, centre coordinate or orientation. The default route list is empty; no hose route is approved. The issue is therefore not missing schema or sweep code; it is missing verified endpoint and hose-assembly evidence.

### Current source implications

- Hydronic HL 04.06 hose table starts at 50 L/min and does not size MHY4's 8–35 L/min range.
- KLEEMANN KZA 80×5 and GMV 1001 SL 80×5 are useful comparison drawings but have different cylinder envelope/port arrangements; no port geometry is transferred to Hydronic.
- Conforti/AHP/Hidroteknik remain generic industrial CAD sources. No configured sample STEP has been imported as the Hydronic jack.
- The route must remain absent/blocked until both endpoints and the exact hose assembly are source-backed.

