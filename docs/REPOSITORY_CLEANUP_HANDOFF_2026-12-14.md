# گزارش پاک‌سازی و اقلام واگذارشده — 2026-12-14

مخزن: `emanshahbaz405-gif/IlianaLift`
شاخه مرجع: `main`
HEAD هنگام ممیزی: `4a537e9ba285f80a9814ab51f0a6e9fba5861946`

## نتیجه پاک‌سازی آرشیوها

- درخت `floot-app/` در `main` وجود ندارد (درخواست GitHub برای مسیر 404 برگرداند).
- درخت `engineering-app/supabase/` در `main` وجود ندارد (404).
- اسناد ممیزی و تعیین تکلیف آرشیوها در `docs/LEGACY_ARCHIVE_DISPOSITION.md` و `docs/LEGACY_MIGRATION_AUDIT.md` باقی مانده‌اند.
- هیچ migration قدیمی Supabase اجرا نشده است.

## تعیین تکلیف PR شماره 6

PR #6 در 2026-12-14 بدون merge بسته شد؛ چون موارد مفیدش در `main` حاضرند یا با نسخه کامل‌تر جایگزین شده‌اند:
- CI فعال برنامه React، شامل audit/lint/typecheck/test/build.
- `cloudflare/worker/wrangler.preview.jsonc`.
- `engineering-app/.env.example` و `engineering-app/.env.preview.example`.
- `engineering-app/src/lib/api.ts` و آزمون URL API.
- مستندات معماری، نقشه راه و راهنمای Worker.

فایل `cloudflare/worker/migrations/0001_init.sql` از PR6 عمداً منتقل نشد؛ این baseline با زنجیره migration فعلی D1 هم‌خوان نیست و نباید اجرا شود. شاخه `stage-1/architecture-and-ci` حذف نشده است.

## شاخه‌های قدیمی که از main عقب‌اند و کاندید حذف‌اند

مقایسه Git نشان داد این شاخه‌ها هیچ commit جلوتر از main ندارند (ahead_by=0). حذف آن‌ها پس از تأیید مالک کم‌ریسک است:
- `docs/p0-cad-postmerge-audit-20261214`
- `fix/occt-contact-dimension-classification`
- `fix/occt-exact-contact-distance-20261212`
- `stage-5a/viewport-selection-20261212`
- `stage-5b/cad-regression-tests-20261212`
- `stage-5c/occt-wasm-integration-20261212`
- `stage-5d-assembly-occt-integration-20261212`
- `stage-5d-group-rotation-uniform-scale-20261212`

## شاخه‌هایی که نباید بدون ممیزی بیشتر حذف شوند

این شاخه‌ها commitهای یکتای جلوتر از main دارند یا داده/قابلیت منحصربه‌فرد در مقایسه ثبت شده است:
- `feat/partner-project-access`: یک commit جلوتر؛ شامل migration 0008 و پیاده‌سازی واگذاری پروژه به همکار. این قابلیت مرتبط با شکاف دسترسی partner است و نیازمند بررسی/انتقال انتخابی است.
- `feat/stage-2-cad-d1-persistence`: 45 commit جلوتر و 109 عقب‌تر؛ شاخه واگرا با کارهای ذخیره‌سازی مهندسی. باید با کد فعلی snapshot persistence تطبیق داده شود.
- `integration/pr20-selective-stage5-20261214`: 22 commit جلوتر و 11 عقب‌تر؛ شاخه واگرا با تغییرات CAD/Sketch و اسناد فنی. نباید یک‌جا ادغام شود یا فعلاً حذف شود.
- `stage-5-sketch-solver-curves-20261212`: 47 commit جلوتر و 57 عقب‌تر؛ تغییرات حل‌گر Sketch و هندسه منحنی؛ نیازمند تطبیق انتخابی با main.
- `stage-5d-multi-select-group-transform-20261212`: 65 commit جلوتر و 76 عقب‌تر؛ تغییرات انتخاب گروهی/تبدیل اسمبلی و تست مرجع؛ نیازمند تطبیق انتخابی.
- `stage-4/escalator-wizard-20261212`: 9 commit جلوتر و 107 عقب‌تر؛ تغییرات wizard پله‌برقی؛ پیش از حذف باید تطبیق فایل‌به‌فایل شود.
- `stage-1/architecture-and-ci`: شاخه PR6 بسته‌شده، 18 commit جلوتر و 174 عقب‌تر؛ PR6 محتوای مفیدش در main حاضر است، اما تاریخچه واگراست.
- `emanshahbaz405-gif-patch-1`: یک commit جلوتر؛ چهار فایل فنی DWG/PDF یکتا دارد و باید حفظ/بررسی شود.

## مسیرهایی که در main باقی ماندند و نباید اکنون حذف شوند

- `IlianaLift.ir `: فایل HTML قدیمی با نام دارای فاصله انتهایی؛ محتوای وب‌سایت قدیمی را نگه می‌دارد. مسیر غیرعادی است، اما حذف آن ممکن است محتوای مرجع را از بین ببرد. پس از تأیید اینکه `index.html` تمام محتوای لازم را پوشش می‌دهد، مالک می‌تواند آن را حذف کند.
- `engineering-app/src/lib/flootLiftCadCore.ts` و `engineering-app/src/lib/flootLiftDesignEngine.ts`: با وجود نام تاریخی، از `CadWorkspacePage.tsx` وارد می‌شوند و فعال‌اند؛ حذف مستقیم باعث شکستن برنامه می‌شود.
- `engineering-app/src/components/cad/LegacyLiftDesignerPanel.tsx`: از `AdvancedCadWorkbench.tsx` وارد می‌شود و فعال است؛ ابتدا باید جایگزین و importها اصلاح شوند.
- اسناد `docs/LEGACY_*.md`: سابقه انتقال و تصمیم‌های عدم انتقال را نگه می‌دارند؛ آرشیو اجرایی نیستند.

## محدودیت ابزار

اتصال GitHub موجود امکان مشاهده و مقایسه شاخه‌ها و بستن PR را داشت، اما ابزار حذف Git ref/branch در دسترس نبود. بنابراین هیچ شاخه‌ای در این عملیات حذف نشد. حذف شاخه‌های کاندید بالا باید از GitHub UI انجام شود؛ شاخه‌های دارای commit یکتا فقط پس از بررسی محتوایی حذف شوند.

## وضعیت انتشار سایت

- Zone دامنه `ilianalift.ir` در Cloudflare فعال است.
- درخواست فهرست DNS برای این Zone صفر رکورد برگرداند.
- Worker با نام `ilianalift-api` روی hostname مربوط به `workers.dev` مستقر است؛ نمودار Cloudflare custom domain یا route اختصاصی برای آن نشان نداد.
- بنابراین در زمان ممیزی، میزبانی frontend عمومی و اتصال دامنه `ilianalift.ir` اثبات نشده و سایت از دامنه اصلی در دسترس نیست.
- Worker API و سایت frontend دو چیز جدا هستند؛ استقرار Worker به معنی انتشار سایت نیست.

## CI

چهار workflow خودکار مربوط به آخرین commit main در زمان بررسی همگی موفق بودند: IlianaLift CI، project core quality، OCCT WebAssembly integration و OCCT exact contact. هیچ اجرای مجددی آغاز نشد.

## محدودیت تغییرات

هیچ DNS، secret، migration D1، داده Production، Worker deployment یا انتشار Frontend در این ممیزی تغییر نکرد.
