# کتابخانه منابع نقشه و کاتالوگ پله‌برقی — 2027-01-02

این فهرست برای توسعه CAD و طراحی assembly است. هر منبع با دامنه استفاده مشخص شده تا ابعاد مدل‌های مختلف با یکدیگر مخلوط نشوند.

## 1. Donghua — Escalator Step Chains

- PDF ناشر: https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf
- صفحه محصول/کاتالوگ: https://www.dhchain.com/
- نوع سند: نقشه‌های زنجیر پله‌برقی، نماهای زنجیر و جدول ابعاد چند خانواده.
- ارزش برای پروژه: مرجع مستقیم C-13T و چند خانواده دیگر؛ نشان‌گذاری pitch، roller، pin، bush، plate و step distance.
- C-13T values: P=68.40 mm، d1 max=32.0 mm، b1=20.6 mm، d2 max=14.29 mm، L max=45.0 mm، Lc max=50.85 mm، d3=23.5 mm، d4=28.5 mm، L1 max=40.85 mm، h2 max=38.5 mm، t/T=4.8 mm، Le=410.4 mm.
- محدودیت: این PDF ابعاد tooth profile چرخ‌زنجیر، roller axial width، contour کامل plate، fit و جزئیات اتصال step axle را برای C-13T مشخص نمی‌کند. از جدول به‌تنهایی نباید solid ساختنی برای این موارد ساخته شود.

## 2. PTI — Escalator Step Chains

- PDF مستقیم: https://pti.eu/pdf/chains/Conveyor%20Chains/Escalatorstep.pdf
- نوع سند: نقشه‌های زنجیر پله‌برقی و جدول چند خانواده، شامل C-13T، P67-FD، C-16V، C-12V و زنجیرهای دیگر.
- ارزش: cross-check مستقل نام‌گذاری ابعاد و اندازه‌های C-13T؛ نمایش chain links، pins، bushes، rollers و فاصله گام تا step.
- نکته مهم: خود PDF در بخش‌های مختلف چند نوع زنجیر با فاصله سه‌گام یا شش‌گام را نشان می‌دهد. برای C-13T جدول اصلی مقدار Le=410.4 mm (شش گام) می‌دهد؛ این مقدار نباید با زنجیرهای دیگر یا نقشه‌های سه‌گام اشتباه شود.
- محدودیت: نقشه sprocket tooth و جزئیات ساخت attachment/step axle برای C-13T را تکمیل نمی‌کند.

## 3. WITRA / Wippermann — Main Catalogue, ISO 606 Sprockets

- PDF مستقیم: https://dunbelt.com/wp-content/uploads/pdf/witra/Catalogo-Geral-WITRA.pdf
- نسخه سند: Witra HK-02/2022.
- صفحات چاپی مرتبط: 42–46.
- نوع سند: نقشه‌های sectional sprocket، زنجیرهای ISO 606 و جداول ابعاد بر اساس تعداد دندانه.
- ارزش: مرجع آموزشی برای ساختار نقشه sprocket، پارامترهای pitch diameter، outside diameter، bore، axial width، tooth width و hub.
- محدودیت حیاتی: جدول‌های این سند برای زنجیرهای استاندارد ISO 606 نظیر 06B/08B/10B هستند، نه زنجیر پله‌برقی C-13T. هیچ‌یک از اعداد، tooth profileها یا boreها نباید به C-13T منتقل شوند. فقط روش dimensioning و ساختار نقشه به‌عنوان الگو قابل استفاده است.

## 4. Mitsubishi Electric — Escalator Series Z

- PDF مستقیم: https://www.mitsulift.com/wp-content/uploads/2018/07/Escalator.pdf
- صفحات مرتبط: بخش «Layout for EN115 Code — Escalator Series Z»، صفحه چاپی مربوط به EN 30° (در PDF حدود صفحه 13).
- نوع سند: plan/layout، side elevation، support beam section، floor opening/foundation و ابعاد نصب.
- ارزش: مرجع مناسب برای ساختار نقشه‌های plan/elevation/section، موقعیت تکیه‌گاه‌ها، فضاهای آزاد، انتهای truss و اتصال به سازه ساختمان.
- محدودیت: داده‌های ابعادی Series Z و کد/نسخه مشخص آن هستند. برای مدل عمومی IlianaLift فقط الگوی ترسیم و interface checklist استفاده شود؛ ابعاد باید با پیکربندی پروژه و مرجع سازنده خودش تعیین شوند.

## 5. KONE — TransitMaster 140 Planning Guide

- PDF مستقیم: https://www.kone.fi/Images/planning-guide-kone-transitmaster-140_tcm36-19064.pdf
- نوع سند: planning dimensions، side elevation، مقطع عرضی، support span، truss dimensions و reaction force formulas.
- ارزش: برای طراحی ساختار داده truss، تکیه‌گاه‌های انتهایی/میانی، مقطع عرضی و خروجی reaction table مفید است.
- محدودیت: مدل TransitMaster 140 و پیکربندی اعلام‌شده در سند (30°، step width 1000 mm، چهار پله افقی در هر landing و code مشخص) را توصیف می‌کند. فرمول‌ها/ابعاد آن به سایر مدل‌ها تعمیم خودکار ندارند.

## 6. Otis — US5819910A, Noise Reduced Step Chain Sprocket

- صفحه ثبت اختراع: https://patents.google.com/patent/US5819910A/en
- PDF: https://patentimages.storage.googleapis.com/2f/ca/3a/587c6e52ba7bf4/US5819910.pdf
- نوع سند: ثبت اختراع با شکل‌های مفهومی escalator، step chain، drive sprocket و نحوه تماس bush با دندانه.
- ارزش: شکل‌های 1 تا 5 برای شناخت رابطه step chain strands، connecting axles، sprocket body، tooth roots و engagement؛ همچنین یک نمونه overlay انعطاف‌پذیر برای کاهش صدای تماس را توضیح می‌دهد.
- محدودیت: سند نقشه ساخت dimensioned یا مشخصات یک sprocket قابل سفارش برای C-13T نیست. هیچ ابعاد دندانه، تعداد دندانه، bore، ماده یا load rating از آن به‌عنوان داده ساخت برداشت نشود.

## 7. اصول استفاده از این منابع در مدل CAD

1. هر قطعه باید manufacturer/model/part number/source/revision و واحدهای خود را داشته باشد.
2. نقشه عمومی یا ثبت اختراع فقط می‌تواند مرجع مفهومی باشد، مگر اینکه ابعاد و رابط‌های لازم برای ساخت را مشخص کرده باشد.
3. زنجیر و sprocket باید به‌صورت matched interface بررسی شوند: pitch، roller/bush diameter، width، tooth space، chain articulation، engagement phase و side clearance.
4. قطر گام sprocket به‌تنهایی tooth profile را تعیین نمی‌کند؛ profile باید از استاندارد/نقشه سازنده یا CAD معتبر اخذ شود.
5. برای assembly پله‌برقی باید علاوه بر زنجیر، attachment/axle، shafts، bearings، guide rails، tensioning system، truss و mounting interfaces منبع داشته باشند.
6. مدل CAD تا وقتی ابعاد کلیدی و B-rep/STEP معتبر ندارد، باید با وضعیت `reference-only` یا `layout-envelope-unverified` مشخص شود و در BOM ساخت/خرید قطعی شمرده نشود.

## وضعیت دریافت فایل‌ها

لینک‌های اصلی ناشر/ثبت اختراع ثبت شده‌اند تا فایل PDF مستقیماً دریافت شود. تلاش برای ذخیره باینری این PDFها از محیط اجرای ممیزی انجام شد اما DNS/اتصال خروجی به میزبان‌های فایل در این محیط برقرار نشد؛ بنابراین PDFها به‌عنوان فایل محلی یا دارایی commit‌شده معرفی نمی‌شوند.
