# مالکیت و میزبانی first-party دارایی‌های OCCT

## هدف
حذف وابستگی runtime هسته CAD به CDN عمومی و کنترل نسخه، جفت فایل JavaScript glue/WASM، integrity، cache policy و notices توسط IlianaLift.

## وضعیت مشاهده‌شده در سورس (2026-12-11)
- Worker CAD برنامه React در `engineering-app/public/workers/occt-cad-worker.js` قرار دارد.
- این Worker، `occt-wasm@5.27.0` را از jsDelivr وارد می‌کند و فایل `occt-wasm.wasm` را نیز از jsDelivr بارگیری می‌کند.
- فایل Worker در مخزن موجود است، اما کد Worker به‌تنهایی شامل باینری WASM یا glue module تولیدشده نیست.
- مسیر `engineering-app/src/engineering/occtRuntime.ts` آدرس Worker محلی برنامه را تعریف می‌کند؛ این موضوع به معنی self-host شدن glue و WASM نیست.
- برنامه فعلی React/Cloudflare است؛ مستندات قدیمی که مسیر فعال را `floot-app/workers/` معرفی می‌کنند با baseline فعلی منطبق نیستند.

## معماری مقصد
دارایی‌ها باید در یک مسیر versioned تحت کنترل IlianaLift قرار گیرند. مسیر فیزیکی و URL عمومی هنوز انتخاب/تأیید نشده است و نباید از روی نام پوشه حدس زده شود.

نمونه چیدمان مفهومی:
```text
vendor/occt-wasm/5.27.0/
  occt-wasm.js
  occt-wasm.wasm
  license-notices/
  asset-manifest.json
```

نام فایل‌ها باید از artifact واقعی package استخراج شود. glue و WASM باید از همان نسخه باشند و جداگانه به‌روزرسانی نشوند.

## مراحل لازم
1. دریافت tarball دقیق `occt-wasm@5.27.0` از npm.
2. بررسی `package.json`، فایل‌های dist، جفت glue/WASM، licenseها و source references.
3. ثبت SHA-256 و اندازه دقیق هر فایل و نسخه upstream در manifest.
4. بررسی گزینه‌های میزبانی در Cloudflare Pages یا R2/مسیر static تحت کنترل مالک؛ انتخاب فقط پس از بررسی محدودیت اندازه، MIME، cache، CORS و هزینه.
5. نگهداری notices و source/replacement instructions لازم برای مجوزهای package.
6. تغییر Worker برای بارگیری glue و WASM از URLهای first-party نسخه‌دار.
7. تأیید اینکه تمام مسیرهای CAD از یک نسخه واحد استفاده می‌کنند.
8. پس از اجازه مالک، آزمون cold/warm cache، MIME، integrity، CSP، موبایل، حافظه، قطع دانلود و عملیات هندسی نمونه.
9. تنها پس از موفقیت آزمون‌ها وابستگی CDN از مسیر Production حذف شود.

## محدودیت‌ها و گیت‌ها
- مستندات upstream برای برنامه‌ریزی loader کافی است، اما جایگزین دریافت artifact و ثبت hash واقعی نیست.
- نسخه 5.27.0 طبق مستندات upstream به WebAssembly SIMD، tail calls و exception handling نیاز دارد؛ حداقل مرورگر باید با آزمون واقعی تعیین شود.
- هر instance هسته باید در Worker مدیریت شود؛ lifecycle و آزادسازی حافظه اهمیت دارد.
- تا پیش از اثبات URL، response headers، digest و بارگیری موفق در مرورگر، ادعای self-hosting یا CDN independence مجاز نیست.
- در وضعیت فعلی CDN عمومی هنوز وابستگی runtime است و هیچ فایل WASM در این مخزن به‌عنوان دارایی self-host شده تأیید نشده است.

## وضعیت کار
- [x] محل Worker فعال در سورس React شناسایی شد.
- [x] نسخه و URLهای CDN در Worker شناسایی شدند.
- [ ] tarball دقیق npm دریافت و بررسی نشده است.
- [ ] hash و اندازه واقعی glue/WASM ثبت نشده است.
- [ ] میزبان first-party و URL نهایی انتخاب/تأیید نشده است.
- [ ] میزبانی و بارگیری مرورگری first-party انجام/تأیید نشده است.
- [ ] حذف CDN از runtime انجام نشده است.

## تصمیم فعلی
مسیر فعلی CDN تا زمان آماده‌شدن جفت دارایی first-party و آزمون موفق حفظ شود. هیچ loader یا URL عملیاتی صرفاً بر اساس این سند تغییر نکند.
