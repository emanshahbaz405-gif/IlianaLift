# ماتریس ردیابی دروازه‌های تأیید مهندسی محرکه کششی — 2027-01-01

## هدف و وضعیت کنترل‌شده

این سند چهار دروازه باز تأیید مهندسی محرکه کششی را به ورودی‌های محاسباتی، خروجی‌های وابسته، مدارک لازم و معیارهای پذیرش متصل می‌کند. هدف آن ردیابی شواهد است؛ این سند به‌تنهایی هیچ محاسبه، قطعه یا آرایش آسانسوری را تأیید نمی‌کند.

- مخزن: `emanshahbaz405-gif/IlianaLift`
- شاخه: `main`
- ماژول محاسبه مرکزی موجود: `engineering-app/src/engineering/tractionDriveCalculation.ts`
- نسخه کد مبنای آزموده‌شده: `153cedbee5cb1050a3512a64c76195504ce38de4`
- وضعیت کلی: **PRELIMINARY — ENGINEERING SIGN-OFF OPEN**
- APK و انتشار Production: خارج از محدوده این تغییر و انجام‌نشده.

## قواعد ردیابی و بستن دروازه

هر مدرک باید یک شناسه یکتا و حداقل این مشخصات را داشته باشد: عنوان/نوع سند، سازنده و مدل تجهیز، شماره سند یا نقشه، بازنگری، تاریخ انتشار، صفحه/جدول/جزئیات مرتبط، منبع دریافت، وضعیت اصالت/تأیید، و شخص/مرجع بازبین.

یک دروازه فقط وقتی بسته می‌شود که:
1. مدارک مربوط به همان مدل و پیکربندی واقعی پروژه باشند؛
2. بازنگری و اعتبار سند کنترل شده باشد؛
3. داده‌ها به پارامترهای مشخص پروژه نگاشت شده باشند؛
4. ناسازگاری‌ها و فرض‌های باز حل شده باشند؛
5. محاسبات مربوطه با معیار استاندارد قابل اعمال و محدودیت سازنده بازبینی شده باشند؛
6. خروجی‌های وابسته با همان revision پروژه دوباره محاسبه و ردیابی شده باشند؛
7. بازبینی مهندسی و تأیید مسئول ذی‌صلاح ثبت شده باشد.

وجود تست نرم‌افزاری سبز، جای هیچ‌یک از این شروط را نمی‌گیرد. مقدار تخمینی، پیش‌فرض یا نمونه کاتالوگ نباید به‌عنوان داده تأییدشده پروژه ثبت شود.

## ماتریس اصلی ردیابی

| شناسه / دروازه | ورودی‌های محاسباتی و داده‌های مورد نیاز | مدرک مرجع الزامی | خروجی‌ها و مصرف‌کنندگان وابسته | معیار بستن / وضعیت |
|---|---|---|---|---|
| G1 — مسیر واقعی طناب و آرایش تعلیق | نسبت تعلیق؛ تعداد طناب؛ طول واقعی هر قطعه؛ مسیر و نقاط عبور؛ طول شاخه‌های معلق در وضعیت‌های مختلف؛ نقاط مهار و نوع اتصال؛ محل و جرم طناب جبران؛ روش هم‌ترازسازی و توزیع بار؛ قطر فلکه‌ها و انحراف مسیر | نقشه مصوب reeving/rope arrangement برای مدل ماشین انتخاب‌شده؛ نقشه مهار و ترمینیشن؛ نقشه و مشخصات طناب جبران؛ دستورالعمل equalization و نصب سازنده | جرم کل طناب و سهم هر شاخه؛ کشش هر طناب در سمت کابین و وزنه؛ بارهای مهار؛ مسیر CAD و طول‌های BOM؛ ورودی‌های بارگذاری فلکه و محاسبات خستگی | طول طناب فعلی فقط برآورد travel × reeving ratio است. تا تأیید نقشه و بارگذاری واقعی شاخه‌ها، این دروازه باز است. |
| G2 — هندسه شیار و ظرفیت کشش | قطر و ساختار طناب؛ قطر فلکه؛ تعداد و گام شیار؛ پروفیل/زاویه/عمق شیار؛ زاویه تماس و wrap؛ ضریب اصطکاک معتبر برای ترکیب واقعی؛ فشار تماس مجاز؛ وضعیت سطح/سایش؛ نسبت کشش دو سمت | نقشه مقطع شیار با ابعاد و تلرانس؛ دیتاشیت طناب؛ جدول کشش/traction و محدودیت فشار تماس سازنده برای همان ترکیب طناب و شیار؛ دستورالعمل وضعیت سطح و معیار سایش | D/d؛ نسبت کشش؛ فشار تماس و ظرفیت کشش؛ حاشیه لغزش/traction reserve؛ هشدار ناسازگاری طناب-فلکه؛ گزارش مهندسی و وضعیت انتخاب تجهیز | Capstan فعلی فقط screening است و پروفیل واقعی شیار و فشار تماس را محاسبه نمی‌کند. جدول Montanari MGV25M Rev.11 Table 14 فقط ترکیب‌های منتشرشده را کنترل می‌کند و جای نقشه مقطع و داده کشش را نمی‌گیرد. باز است. |
| G3 — گیربکس، موتور و ترمز | نسبت انتقال و آرایش انتقال؛ نگاشت سرعت موتور به فلکه؛ راندمان تابع بار/سرعت؛ اینرسی موتور، گیربکس، فلکه و اجزای دوار؛ اصطکاک و تلفات؛ چرخه کاری و تعداد استارت؛ محدودیت حرارتی؛ گشتاور/سرعت ترمز و رفتار در قطع برق/خطا | دیتاشیت و منحنی‌های موتور؛ نقشه و دیتاشیت گیربکس؛ منحنی راندمان؛ داده اینرسی؛ مشخصات یاتاقان/تلفات؛ duty rating و thermal limits؛ دیتاشیت و محاسبات ترمز/کنترلر از سازندگان | دور موتور و فلکه؛ گشتاور پیوسته/قله در دو سمت؛ توان ورودی؛ تلفات و گرمایش؛ زمان/گشتاور توقف؛ sizing موتور/گیربکس/ترمز؛ محدودیت‌های گزارش و BOM | مدل فعلی سرعت و گشتاور را در سمت فلکه برآورد می‌کند و driveEfficiency ورودی ساده است؛ نگاشت واقعی موتور/گیربکس، نقشه راندمان، اینرسی دورانی، گرمایش و عملکرد ترمز اثبات نشده‌اند. باز است. |
| G4 — ایمنی طناب، خستگی و توقف | ساختار و کلاس طناب؛ MBL معتبر؛ بازده ترمینیشن؛ D/d برای همه فلکه‌ها؛ تعداد و دامنه سیکل‌های خمشی؛ فشار/هندسه شیار؛ توزیع واقعی بار؛ ضریب ایمنی طبق استاندارد؛ شتاب/کاهش سرعت و حالت‌های توقف؛ بار کامل/خالی؛ شرایط اضطراری و خطا | گواهی و دیتاشیت طناب؛ محدودیت خمشی سازنده؛ داده ترمینیشن؛ استاندارد و نسخه قابل اعمال؛ محاسبات سازنده ماشین/ترمز؛ سناریوهای طراحی و معیارهای پذیرش مصوب | ضریب ایمنی طناب؛ عمر/خستگی خمشی؛ ارزیابی D/d؛ ظرفیت کشش و حاشیه؛ بار ترمینیشن و مهار؛ گشتاور/فاصله/زمان توقف؛ نتیجه حالت‌های عادی و اضطراری؛ وضعیت تأیید طراحی | screeningStrengthRatio و D/d فعلی خروجی مقدماتی‌اند و ارزیابی عمر خستگی یا انطباق استاندارد محسوب نمی‌شوند. تا بررسی کامل سناریوها با استاندارد و مدارک سازنده، باز است. |

## نگاشت دقیق به مدل محاسباتی موجود

ماژول مرکزی فعلی `tractionDriveCalculation.ts` ورودی‌های زیر را می‌پذیرد. وجود فیلد در نرم‌افزار به معنی وجود داده واقعی و تأییدشده نیست.

| فیلد فعلی | دروازه | نقش / محدودیت ردیابی |
|---|---|---|
| `suspensionRatio`, `ropeCount` | G1 | آرایش پایه تعلیق؛ باید با نقشه واقعی تطبیق داده شود. |
| `travelMm` | G1 | در حال حاضر برای برآورد طول طناب استفاده می‌شود، نه طول واقعی شاخه‌ها. |
| `ropeLinearMassKgPerM` | G1 | باید از دیتاشیت طناب انتخاب‌شده و طول واقعی به دست آید. |
| `ropeDiameterMm`, `sheaveDiameterMm` | G2, G4 | مبنای D/d؛ به‌تنهایی خستگی یا سازگاری شیار را اثبات نمی‌کند. |
| `sheaveGrooveCount` | G2 | تعداد شیارها؛ هندسه مقطع، زاویه و فشار تماس را تعریف نمی‌کند. |
| `grooveFrictionCoefficient`, `wrapAngleDeg` | G2 | اختیاری و صرفاً برای Capstan screening؛ نباید به‌عنوان تأیید traction تلقی شود. |
| `ropeMinimumBreakingLoadKN` | G4 | باید برای ساختار/قطر/کلاس واقعی طناب مستند باشد. |
| `ropeTerminationEfficiency` | G1, G4 | باید برای نوع ترمینیشن انتخاب‌شده از مرجع معتبر اخذ شود. |
| `ropeDynamicFactor`, `accelerationMs2` | G3, G4 | اثر دینامیکی و شتاب؛ تعریف عامل دینامیکی باید از دوباره‌شماری شتاب جلوگیری کند. |
| `driveEfficiency` | G3 | ورودی ساده فعلی؛ جایگزین منحنی راندمان وابسته به نقطه کار نیست. |
| `ratedLoadKg`, `carMassKg`, `balanceFactor`, `carSpeedMs` | G1, G3, G4 | باید با داده‌های مصوب کابین، بار نامی، وزنه تعادل و مشخصات سرعت تطبیق داده شوند. |

## نگاشت خروجی‌ها به مصنوعات مهندسی

| خروجی مرکزی | مصرف‌کننده/مصنوع | شرط استفاده |
|---|---|---|
| `estimatedRopeLengthPerRopeM`, `estimatedTotalRopeMassKg` | گزارش محاسبات، بارگذاری CAD و BOM | تا جایگزینی با طول واقعی مسیر، فقط با برچسب estimate و بدون تأیید خرید/ساخت. |
| `staticCarSideTensionPerRopeKN`, `staticCounterweightSideTensionPerRopeKN`, `designTensionPerRopeKN` | گزارش بار طناب، ترمینیشن و مهارها | فقط پس از تطبیق آرایش و توزیع بار با G1 و ضرایب مستند. |
| `sheaveToRopeDiameterRatio` | گزارش D/d و کنترل اولیه هندسی | screening است؛ پذیرش خستگی تابع سازنده و استاندارد و چرخه واقعی است. |
| `tensionRatio`, `capstanCapacityRatio`, `capstanScreeningReserve` | گزارش مقدماتی کشش | screening-only تا تأیید G2؛ مقدار Capstan به‌تنهایی مجوز انتخاب نیست. |
| `steadySheaveTorqueNm`, `peakSheaveTorqueNm`, `requiredSheaveSpeedRpm` | تحلیل محرکه و CAD تجهیزات | سمت فلکه؛ برای انتخاب موتور/گیربکس باید G3 تکمیل شود. |
| `steadyDriveInputPowerKw`, `estimatedDriveInputPowerKw` | گزارش توان و BOM | برآورد بر اساس راندمان ورودی ساده؛ بدون نقشه راندمان و duty سازنده تأیید نهایی نیست. |
| `effectiveBreakingLoadPerRopeKN`, `screeningStrengthRatio` | گزارش مقدماتی طناب | screening؛ ضریب ایمنی قابل پذیرش و عمر خستگی را به‌تنهایی اثبات نمی‌کند. |
| همه مقادیر مشتق‌شده | گزارش، مدل CAD مشتق‌شده و BOM revision-gated | فقط اگر calculation source revision با project revision برابر باشد؛ داده stale نباید به‌عنوان مقدار جاری منتشر شود. |

## دفتر شواهد مورد انتظار

برای هر ردیف شواهد، یک رکورد مستقل با قالب زیر ثبت شود. خانه خالی به معنی «تأییدنشده» است، نه مقدار قابل استنتاج.

| Evidence ID | Gate | پارامتر/ادعا | سازنده/مدل | سند/شماره نقشه | Rev./تاریخ | صفحه/جزئیات | مقدار و واحد | وضعیت اصالت/تأیید | بازبین | وضعیت |
|---|---|---|---|---|---|---|---|---|---|---|
| E-G1-001 | G1 | مسیر واقعی و طول شاخه‌ها | در انتظار مدل انتخابی | در انتظار نقشه | — | — | — | دریافت نشده | — | OPEN |
| E-G2-001 | G2 | مقطع و زاویه شیار | در انتظار مدل انتخابی | در انتظار نقشه | — | — | — | دریافت نشده | — | OPEN |
| E-G3-001 | G3 | نسبت انتقال و منحنی راندمان | در انتظار مدل انتخابی | در انتظار دیتاشیت | — | — | — | دریافت نشده | — | OPEN |
| E-G4-001 | G4 | معیار خستگی و ضریب ایمنی | طناب/ماشین انتخابی | استاندارد و دیتاشیت لازم | — | — | — | دریافت نشده | — | OPEN |

## کنترل انتشار و تغییرات

- هیچ‌یک از چهار دروازه با صرفاً سبز شدن تست نرم‌افزار بسته نمی‌شود.
- تا بسته شدن G1 تا G4، وضعیت طراحی و خروجی‌ها باید Preliminary/Unverified باقی بماند.
- مقادیر فاقد مدرک نباید به‌صورت مشخصات قطعه تأییدشده در BOM یا نقشه ساخت ظاهر شوند.
- تغییر در ورودی مستندشده باید revision محاسبه و مصنوعات وابسته را باطل/بازمحاسبه کند؛ کنترل stale موجود باید حفظ شود.
- تغییر این سند، تغییر فرمول‌های محاسبه نیست. هیچ کد محاسباتی یا مقدار پیش‌فرضی در این مرحله تغییر نمی‌کند.
- بستن هر دروازه نیازمند بررسی مهندس مسئول و ثبت مرجع استاندارد/سازنده و بازنگری سند است.

## وضعیت نهایی این بازبینی

| دروازه | وضعیت |
|---|---|
| G1 — مسیر طناب | OPEN — نقشه واقعی و داده‌های آرایش لازم است |
| G2 — شیار و کشش | OPEN — مقطع و داده تماس/کشش سازنده لازم است |
| G3 — محرکه و ترمز | OPEN — مشخصات واقعی انتقال، راندمان، اینرسی، حرارت و ترمز لازم است |
| G4 — خستگی و ایمنی | OPEN — ارزیابی کامل مطابق استاندارد قابل اعمال لازم است |

**نتیجه:** ماتریس و نگاشت ردیابی مستند شده‌اند؛ هیچ تأیید مهندسی نهایی صادر نشده است. محاسبات فعلی بدون تغییر باقی مانده‌اند. APK ساخته نشده و Production منتشر نشده است.


## تکمیل جزئی دفتر شواهد — MGV25M / دروازه G3

مدرک عمومی رسمی زیر برای مرجع MGV25M بررسی و به کاتالوگ مرجع پروژه متصل شد:

- Montanari MGV25 Range Installation, Use and Maintenance، بازنگری REV11_04_2026، تاریخ 2026-04-16.
- جدول 6، صفحه چاپی 12: اینرسی 0.2 kg·m²، چرخه کاری 240 starts/hour با 40% ED، گشتاور نامی 385 N·m، گشتاور حداکثر 665 N·m، جرم 180 kg؛ ترمز RTW350 با 2×410 N·m، 2×82 W، 207 VDC و 2×0.4 A.
- صفحه چاپی 22: حفاظت حرارتی PTC، دمای سیم‌پیچ تا 130 °C و فعال‌سازی فن از طریق thermo-contact.
- صفحه چاپی 17، جدول 14 و شکل 4: گزینه‌های فلکه و پاکت ابعادی؛ بدون مقطع کامل شیار.
- صفحه چاپی 24: بار استاتیکی جهت‌دار و اتصالات نصب.
- منبع رسمی: https://www.montanarigiulio.com/wp-content/uploads/2025/06/MANUALE_MGV25_RANGE_ENG_REV11.pdf

| Evidence ID | Gate | پارامتر/ادعا | مرجع دقیق | مقدار ثبت‌شده | وضعیت |
|---|---|---|---|---|---|
| E-G3-002 | G3 | اینرسی ماشین MGV25M | Rev11، جدول 6، صفحه چاپی 12 | 0.2 kg·m² | VERIFIED AS CATALOG REFERENCE; exact order/nameplate pending |
| E-G3-003 | G3 | چرخه کاری | Rev11، جدول 6، صفحه چاپی 12 | 240 starts/hour، 40% ED، S5 | VERIFIED AS CATALOG REFERENCE; project duty match pending |
| E-G3-004 | G3 | مشخصات ترمز RTW350 | Rev11، جدول 6، صفحه چاپی 12 | 2×410 N·m؛ 2×82 W؛ 207 VDC؛ 2×0.4 A | VERIFIED AS CATALOG REFERENCE; stopping analysis pending |
| E-G3-005 | G3 | حفاظت حرارتی | Rev11، بخش 5.2/صفحه چاپی 22 | PTC؛ تا 130 °C؛ fan thermo-contact | VERIFIED AS CATALOG REFERENCE; project control integration pending |
| E-G3-006 | G3 | انتخاب دقیق مدل/ولتاژ/سرعت | پلاک و order sheet همان دستگاه | — | OPEN — code repeated across multiple electrical rows |

**اصلاح مهم:** مقدار چرخه کاری در Rev11 برابر 240 starts/hour است؛ رونویسی قدیمی 180 starts/hour نباید استفاده شود. کاتالوگ مرجع اصلاح/تکمیل شد. این داده‌ها به فرمول محاسبه، تنظیمات پروژه یا تأیید ترمز تزریق نشده‌اند. G3 همچنان OPEN است.


### مدرک تکمیلی G2 — نقشه آزاد پیکربندی MGV25M با فلکه 240 mm

یک نقشه یک‌صفحه‌ای عمومی از تأمین‌کننده Gravit پیدا و بررسی شد:
- صفحه پیکربندی: https://gravit.com.tr/en/product/Montanari-256
- PDF نقشه: https://gravit.com.tr/upload/mgv25m_2407x65.pdf
- پیکربندی درج‌شده در صفحه: فلکه 240 mm، آرایش 2:1، هفت طناب 6.5 mm، ظرفیت 1000 kg، سرعت 2.00 m/s، دور 319 rpm و توان 11.9 kW.
- نقشه ابعاد پاکت و نصب ماشین را نشان می‌دهد؛ مقطع کامل شیار، زاویه/undercut، فشار تماس یا هندسه نشستن طناب را نشان نمی‌دهد.

| Evidence ID | Gate | ادعا | مرجع | وضعیت |
|---|---|---|---|---|
| E-G2-002 | G2 | نقشه پاکت یک مجموعه MGV25M با فلکه 240 mm و 7×6.5 mm | Gravit، نقشه PDF یک‌صفحه‌ای | SUPPLIER CONFIGURATION REFERENCE ONLY — not selected for project; groove profile absent |

این مدرک با ردیف مرجع 210 V / 120 rpm / 5.5 kW یکی نیست و نباید با آن ادغام شود. هیچ فلکه 240 mm برای پروژه انتخاب نشده است؛ G2 همچنان OPEN است.


## تکمیل مرحله زنجیر پله‌برقی و نقشه مرجع — 2027-01-01

- ماژول زنجیر C-13T همچنان از پروفایل مرجع Donghua با گام 68.4 mm، قطر بیرونی رولر حداکثر 32 mm، قطر پین 14.29 mm و عرض داخلی صفحات 20.6 mm استفاده می‌کند.
- نقشه مرجع پارامتریک جدید در مشتق مرکزی پروژه با کلید `drawings.chainReference` تولید می‌شود. در آن شش گام برابر 410.4 mm نمایش داده شده و ابعاد فقط از جدول کاتالوگ گرفته می‌شوند. این خروجی صریحاً NOT FOR MANUFACTURE است.
- عرض داخلی صفحات 20.6 mm به‌عنوان عرض رولر استفاده نشده است؛ مدل‌سازی جامد رولر محوری تا دریافت عرض واقعی رولر غیرفعال می‌ماند.
- نقاط گام زنجیر و مسیر دو زنجیر در مکانیزم موجود هستند، اما لینک‌ها هنوز B-Rep صفحه/بوش/پین کامل نیستند. مسیر شیار چرخ‌زنجیر و نقاط گام، دندانه واقعی محسوب نمی‌شوند.
- تعداد 19 لینک اعلام‌شده در مرجع جداگانه، به حلقه زنجیر C-13T یا تعداد لینک کل مکانیزم تعمیم داده نشده است.
- G2 چرخ‌زنجیر پله‌برقی باز می‌ماند: نقشه سازنده منطبق با C-13T شامل تعداد دندانه، پروفیل کامل، قطر ریشه/سر، عرض پاکت و تلرانس تماس هنوز موجود نیست.
- نقشه‌های plan/elevation/isometric فعلی پله‌برقی هنوز پاکت مفهومی هستند؛ نقشه مرجع زنجیر یک خروجی مجزای ابعادی است و جای نقشه مونتاژ کامل، برش خرپا، زنجیر، شفت، یاتاقان، چرخ‌زنجیر و اتصالات پله را نمی‌گیرد.

**وضعیت مرحله:** زنجیر و حرکت آن در سطح kinematic pitch-point پوشش داده شده و نقشه مرجع ابعادی به مشتق پروژه متصل شده است؛ ساختار جامد کامل، مش‌بندی/تماس واقعی دندانه و نقشه ساخت هنوز تأیید نشده‌اند.


## Escalator C-13T source and geometry update — 2027-01-02

- C-13T primary dimensional table has been rechecked against Donghua's public escalator step-chain PDF and its TraceParts listing.
- Exact published pin data: d2 max 14.29 mm, L max 45.0 mm, Lc max 50.85 mm. The central derived mechanism now includes one revolved pin maximum-envelope per chain pitch point in each chain row when the C-13T manufacturer profile is selected. The envelope uses only d2 and L; end-locking features and fits are not inferred.
- C-13T profile now preserves bush d3=23.5, d4=28.5 and L1 max=40.85 with original table labels. No inner/outer diameter semantics are assumed.
- OCCT integration test adds a real cylinder B-rep for Ø14.29 × 45 mm and validates its volume. This validates the primitive solid operation, not a full chain assembly.
- Rollers are still not solid-modelled from this source because axial roller width is not stated. Plate solids and step attachments remain blocked by missing outline, hole/attachment and fit dimensions.
- The six-pitch step interface remains 410.4 mm; the user-provided 19-link reference is not applied to the escalator chain loop.
- Official Donghua general chain-sprocket information is not a C-13T matched tooth drawing. No verified sprocket CAD or tooth profile has been found; G2 remains OPEN. No generic T68/standard roller-chain sprocket is substituted.
- Chain loop, guide rails and step rollers remain kinematic/parametric references; no B-rep tooth contact or manufacturing-level collision validation is claimed.

**Stage 3 status:** partial source-driven component geometry only (pin maximum-envelope). Full chain links, rollers, bushings, step attachments and tooth-engagement solids remain blocked by the specific source data listed in section 14 of the manufacturer source validation report.


## Drawing, assembly and BOM readiness audit — 2027-01-02

| Deliverable | Current repository output | Acceptance boundary / missing source |
|---|---|---|
| Escalator plan, elevation, isometric | Existing parameter-derived SVG views | Layout/conceptual views; not fabrication drawings or validated truss structure |
| C-13T chain dimensional reference | Expanded source-linked sheet; six pitches = 410.4 mm; pin d2/L/Lc, bush d3/d4/L1 labels, plate h2/t, tensile values and mass | Reference-only; not native chain CAD; roller axial width and plate outline absent |
| Chain-loop/return path | Kinematic centerline and guide-rail centerlines in mechanism pose | Pitch-line path only; no matched sprocket teeth, no B-rep engagement, no sourced rail section |
| Truss section and member details | No manufacturer/project-specific truss section accepted | Requires chord/web member profiles, plate thicknesses, weld/bolt details, support positions, design loads and material grades |
| Drive/idler shaft and bearings | Sprocket centerline/pitch-circle placeholders only | Requires shaft diameters/steps/keyways, bearing models and fits, bearing centers/span, housing and axial retention |
| Step attachment assembly | No solid attachment geometry accepted | Requires manufacturer step-axle/attachment drawing, pin projection, transverse spacing and locking details |
| BOM CSV | Exports IDs, grouping/quantity, material, manufacturer evidence, source links, dimensions, and volume basis (OCCT B-rep or bounding-box estimate) | New pin envelopes have no approved material/density/cost or finished geometry; mass remains blank and volume is a bounding-box estimate until an OCCT B-rep is committed. This BOM is not a procurement/manufacturing BOM. |

**Current drawing package decision:** plan/elevation/isometric and the C-13T dimensional reference can be exported for design review. Do not label the package as a completed assembly or manufacturing drawing set. Truss sections, chain return engagement, shaft/bearing sections and step attachment details remain OPEN. The exact-contact smoke test does not close these source and fit requirements.

**Collision validation boundary:** current OCCT tests prove the kernel integration and generic B-rep contact classification. They do not prove zero interference for the full escalator mechanism because the chain plates, roller widths, sprocket teeth, shaft/bearings, step attachments and sourced rail section are not all represented as committed B-reps.


### Chain-loop drawing addition — 2027-01-02

The central derived model now exposes `drawings.chainLoop`. It renders the kinematic closed pitch-line/return path, pitch points and (only when the generated sprocket-center geometry exists) configured pitch circles. It is exported separately as SVG and included in the printable multi-view sheet. The sheet labels pitch circles as references only and marks the view NOT FOR MANUFACTURE. The visual offset between twin rows is not a physical spacing scale; the configured centerline spacing is separately stated.

This adds a review drawing for the chain return path. It does not replace the missing shaft/bearing section, structural truss member sections, step-attachment detail, or a matched C-13T sprocket tooth drawing.


### BOM provenance columns — 2027-01-02

The CSV BOM now includes `Geometry Status`, `Geometry Definition` and `Description` in addition to the existing manufacturer evidence and volume basis. Grouping also separates parts whose geometry status, CAD definition kind or committed B-rep presence differs. A C-13T pin maximum-envelope row is therefore explicitly identified as `layout-envelope-unverified` / `Parametric CAD profile`; its volume remains a bounding-box estimate until an OCCT B-rep is committed. Missing density/material approval means estimated mass is intentionally blank. This prevents a parametric reference envelope from being mistaken for a finished procurement/manufacturing part.
