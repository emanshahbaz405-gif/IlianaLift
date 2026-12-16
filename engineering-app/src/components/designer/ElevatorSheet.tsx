import { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { CATEGORY_FIELDS, type ElevatorCategory, type Specs } from '@/lib/elevatorCatalog';
import { computeEstimates, getEstimate } from '@/lib/elevatorCalculations';

interface SheetOptions { category: ElevatorCategory; specs: Specs; name: string; fa: boolean; }

const LABELS: Record<string, [string, string]> = {
  persons: ['Persons', 'تعداد نفرات'], loadKg: ['Rated load', 'ظرفیت'], stops: ['Stops', 'توقف'],
  floorHeightMm: ['Floor height', 'ارتفاع طبقه'], speedMps: ['Speed', 'سرعت'], cabinWidthMm: ['Car width', 'عرض کابین'],
  cabinDepthMm: ['Car depth', 'عمق کابین'], cabinHeightMm: ['Car height', 'ارتفاع کابین'], doorWidthMm: ['Door width', 'عرض درب'],
  doorType: ['Door type', 'نوع درب'], finish: ['Finish', 'پوشش'], driveType: ['Drive', 'محرک'], arrangement: ['Arrangement', 'چیدمان'],
  pitDepthMm: ['Pit depth', 'عمق چاله'], overheadHeightMm: ['Overhead', 'سربار'],
  platformLengthMm: ['Platform length', 'طول سکو'], platformWidthMm: ['Platform width', 'عرض سکو'],
  carMassKg: ['Car mass', 'جرم کابین'], balanceRatio: ['Balance ratio', 'ضریب توازن'], efficiencyPercent: ['Efficiency %', 'بازده'],
  serviceFactor: ['Service factor', 'ضریب سرویس'], shaftClearanceWidthMm: ['Side clearance', 'فاصله کناری'], shaftClearanceDepthMm: ['Depth clearance', 'فاصله عمقی'],
  riseMm: ['Rise', 'ارتفاع'], angleDeg: ['Angle', 'زاویه'], stepWidthMm: ['Step width', 'عرض پله'],
};
const CATEGORY_NAMES: Record<ElevatorCategory, [string, string]> = {
  passenger: ['Passenger lift', 'آسانسور مسافری'], freight: ['Freight lift', 'بالابر بار'], hospital: ['Hospital lift', 'آسانسور بیمارستانی'],
  home: ['Home lift', 'آسانسور خانگی'], car_lift: ['Car lift', 'خودروبر'], industrial: ['Industrial lift', 'آسانسور صنعتی'], escalator: ['Escalator', 'پله‌برقی'],
};

const esc = (value: string | number) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
const num = (value: unknown) => { const n = Number(value); return Number.isFinite(n) ? n : 0; };

function dimH(x1: number, x2: number, y: number, text: string) {
  return `<g stroke="#1b3350" stroke-width=".25" fill="none"><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/><line x1="${x1}" y1="${y - 1.6}" x2="${x1}" y2="${y + 1.6}"/><line x1="${x2}" y1="${y - 1.6}" x2="${x2}" y2="${y + 1.6}"/></g><text x="${(x1 + x2) / 2}" y="${y - 1.2}" font-size="3" text-anchor="middle" fill="#1b3350">${esc(text)}</text>`;
}
function dimV(x: number, y1: number, y2: number, text: string) {
  return `<g stroke="#1b3350" stroke-width=".25" fill="none"><line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}"/><line x1="${x - 1.6}" y1="${y1}" x2="${x + 1.6}" y2="${y1}"/><line x1="${x - 1.6}" y1="${y2}" x2="${x + 1.6}" y2="${y2}"/></g><text x="${x + 1.2}" y="${(y1 + y2) / 2}" font-size="3" fill="#1b3350" transform="rotate(-90 ${x + 1.2} ${(y1 + y2) / 2})" text-anchor="middle">${esc(text)}</text>`;
}

export function buildSheetSvg({ category, specs, name, fa }: SheetOptions): string {
  const estimates = computeEstimates(category, specs);
  const est = (id: Parameters<typeof getEstimate>[1]) => Math.round(getEstimate(estimates, id));
  const L = (en: string, faText: string) => (fa ? `${faText} / ${en}` : en);
  const out: string[] = [];
  out.push(`<rect x="5" y="5" width="410" height="287" fill="#fff" stroke="#1b3350" stroke-width=".7"/><rect x="10" y="10" width="400" height="277" fill="none" stroke="#1b3350" stroke-width=".35"/>`);

  // Views
  let scaleNote = 'NTS';
  if (category === 'escalator') {
    const length = num(specs.riseMm) > 0 ? est('escalatorLength') || num(specs.riseMm) * 2 : num(specs.riseMm) * 2;
    const rise = num(specs.riseMm);
    const s = Math.min(230 / Math.max(length, 1), 150 / Math.max(rise, 1));
    scaleNote = `1:${Math.round(1 / s)}`;
    const w = length * s, h = rise * s, x0 = 30, y0 = 60 + 150;
    out.push(`<text x="20" y="32" font-size="4" font-weight="700" fill="#1b3350">${esc(L('SIDE ELEVATION', 'نمای جانبی'))}</text>`);
    out.push(`<polygon points="${x0},${y0} ${x0 + w},${y0 - h} ${x0 + w},${y0 - h + 12} ${x0 + 14},${y0 + 12} ${x0},${y0 + 12}" fill="#eef2f5" stroke="#1b3350" stroke-width=".5"/>`);
    out.push(dimH(x0, x0 + w, y0 + 24, `${Math.round(length)}`), dimV(x0 + w + 10, y0 - h, y0, `${Math.round(rise)}`));
  } else {
    const shaftW = est('shaftWidth') || 1800, shaftD = est('shaftDepth') || 2000;
    const cabW = category === 'car_lift' ? num(specs.platformWidthMm) : num(specs.cabinWidthMm);
    const cabD = category === 'car_lift' ? num(specs.platformLengthMm) : num(specs.cabinDepthMm);
    const doorW = num(specs.doorWidthMm);
    const planS = Math.min(120 / shaftW, 80 / shaftD);
    const px = 30, py = 50, pw = shaftW * planS, pd = shaftD * planS;
    out.push(`<text x="20" y="32" font-size="4" font-weight="700" fill="#1b3350">${esc(L('PLAN VIEW', 'پلان'))}</text>`);
    out.push(`<rect x="${px}" y="${py}" width="${pw}" height="${pd}" fill="#f1f5f9" stroke="#1b3350" stroke-width=".7"/>`);
    const cw = cabW * planS, cd = cabD * planS, cx = px + (pw - cw) / 2, cy = py + Math.min(100 * planS, pd - cd);
    out.push(`<rect x="${cx}" y="${cy}" width="${cw}" height="${cd}" fill="#dbe6ef" stroke="#2d5c8a" stroke-width=".5"/>`);
    if (doorW > 0) { const dw = Math.min(doorW, cabW) * planS; out.push(`<line x1="${cx + (cw - dw) / 2}" y1="${cy + cd}" x2="${cx + (cw + dw) / 2}" y2="${cy + cd}" stroke="#d4922a" stroke-width="1.2"/>`); }
    out.push(`<text x="${cx + cw / 2}" y="${cy + cd / 2}" font-size="3" text-anchor="middle" fill="#1b3350">${esc(`${Math.round(cabW)} x ${Math.round(cabD)}`)}</text>`);
    out.push(dimH(px, px + pw, py + pd + 10, `${shaftW}`), dimV(px + pw + 10, py, py + pd, `${shaftD}`));

    const pit = est('pitDepth'), over = est('overheadHeight'), travel = est('travelHeight') || num(specs.floorHeightMm) * Math.max(0, num(specs.stops) - 1);
    const total = Math.max(pit + travel + over, 1);
    const secS = Math.min(185 / total, 60 / shaftW);
    const sx = 190, sy = 40, sw = shaftW * secS, sh = total * secS;
    scaleNote = `1:${Math.round(1 / planS)} (plan) / 1:${Math.round(1 / secS)} (section)`;
    out.push(`<text x="185" y="32" font-size="4" font-weight="700" fill="#1b3350">${esc(L('SECTION', 'مقطع'))}</text>`);
    out.push(`<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="#f1f5f9" stroke="#1b3350" stroke-width=".7"/>`);
    const stops = Math.max(2, Math.round(num(specs.stops)) || 2);
    const step = stops > 14 ? Math.ceil(stops / 10) : 1;
    for (let i = 0; i < stops; i += 1) {
      const y = sy + sh - (pit + (travel * i) / (stops - 1)) * secS;
      out.push(`<line x1="${sx - 3}" y1="${y}" x2="${sx + sw + 3}" y2="${y}" stroke="#64748b" stroke-width=".25" stroke-dasharray="1.5 1"/>`);
      if (i % step === 0 || i === stops - 1) out.push(`<text x="${sx - 4}" y="${y + 1}" font-size="2.6" text-anchor="end" fill="#475569">L${i + 1}</text>`);
    }
    const carH = Math.max(num(specs.cabinHeightMm), 2000) * secS, carW = Math.min(cabW * secS, sw - 2);
    const baseY = sy + sh - pit * secS;
    out.push(`<rect x="${sx + (sw - carW) / 2}" y="${baseY - carH}" width="${carW}" height="${carH}" fill="#dbe6ef" stroke="#2d5c8a" stroke-width=".5"/>`);
    const dx = sx + sw + 12;
    out.push(dimV(dx, sy + sh - pit * secS, sy + sh, `${pit}`), dimV(dx, sy + over * secS, sy + sh - pit * secS, `${Math.round(travel)}`), dimV(dx, sy, sy + over * secS, `${over}`), dimV(dx + 10, sy, sy + sh, `${Math.round(total)}`));
  }

  // Specification table
  const tx = 300, rowH = 5.2;
  let ty = 32;
  out.push(`<text x="${tx}" y="${ty}" font-size="4" font-weight="700" fill="#1b3350">${esc(L('SPECIFICATION', 'مشخصات'))}</text>`);
  ty += 3;
  const rows: Array<[string, string]> = [];
  for (const field of CATEGORY_FIELDS[category]) {
    const raw = specs[field.key];
    if (raw === undefined || raw === '') continue;
    const label = LABELS[field.key] ?? [field.key, field.key];
    rows.push([fa ? label[1] : label[0], `${raw}${'unit' in field && field.unit ? ` ${field.unit}` : ''}`]);
  }
  for (const item of estimates.slice(0, 6)) rows.push([item.id.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()), `${Math.round(item.value * 100) / 100}`]);
  rows.slice(0, 26).forEach(([k, v], i) => {
    const y = ty + i * rowH;
    out.push(`<rect x="${tx}" y="${y}" width="105" height="${rowH}" fill="${i % 2 ? '#f8fafc' : '#fff'}" stroke="#cbd5e1" stroke-width=".15"/><text x="${tx + 2}" y="${y + 3.6}" font-size="2.9" fill="#334155">${esc(k)}</text><text x="${tx + 103}" y="${y + 3.6}" font-size="2.9" text-anchor="end" fill="#0f172a">${esc(v)}</text>`);
  });

  // Title block
  const bx = 190, by = 245;
  out.push(`<rect x="${bx}" y="${by}" width="220" height="42" fill="#fff" stroke="#1b3350" stroke-width=".5"/><line x1="${bx}" y1="${by + 14}" x2="${bx + 220}" y2="${by + 14}" stroke="#1b3350" stroke-width=".3"/><line x1="${bx + 130}" y1="${by + 14}" x2="${bx + 130}" y2="${by + 42}" stroke="#1b3350" stroke-width=".3"/>`);
  out.push(`<text x="${bx + 4}" y="${by + 7}" font-size="5" font-weight="700" fill="#1b3350">${esc(fa ? 'ایلیانا لیفت | Iliana Lift' : 'Iliana Lift')}</text><text x="${bx + 4}" y="${by + 12}" font-size="2.8" fill="#64748b">${esc('Asan Sazan Azar Barzin · ilianalift.ir')}</text>`);
  out.push(`<text x="${bx + 4}" y="${by + 21}" font-size="3" fill="#64748b">${esc(L('Project', 'پروژه'))}</text><text x="${bx + 4}" y="${by + 27}" font-size="4.2" font-weight="700" fill="#0f172a">${esc(name || '—')}</text>`);
  out.push(`<text x="${bx + 4}" y="${by + 34}" font-size="3" fill="#64748b">${esc(L('Type', 'نوع'))}</text><text x="${bx + 4}" y="${by + 39.5}" font-size="3.6" fill="#0f172a">${esc(CATEGORY_NAMES[category][fa ? 1 : 0])}</text>`);
  out.push(`<text x="${bx + 134}" y="${by + 21}" font-size="3" fill="#64748b">${esc(L('Date', 'تاریخ'))}: ${esc(new Date().toISOString().slice(0, 10))}</text><text x="${bx + 134}" y="${by + 27}" font-size="3" fill="#64748b">${esc(L('Scale', 'مقیاس'))}: ${esc(scaleNote)}</text><text x="${bx + 134}" y="${by + 33}" font-size="3" fill="#64748b">${esc(L('Units', 'واحد'))}: mm</text><text x="${bx + 134}" y="${by + 39}" font-size="3" fill="#64748b">${esc(L('Sheet', 'برگ'))} 1/1 · Rev A</text>`);
  out.push(`<text x="20" y="282" font-size="3" fill="#b45309">${esc(L('Preliminary drawing for design review only — not for construction.', 'نقشه اولیه برای بررسی طراحی؛ مناسب اجرا نیست.'))}</text>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297" width="420mm" height="297mm" font-family="Vazirmatn, Tahoma, Arial, sans-serif">${out.join('')}</svg>`;
}

export function ElevatorSheet({ category, specs, name }: { category: ElevatorCategory; specs: Specs; name: string }) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const svg = useMemo(() => buildSheetSvg({ category, specs, name, fa }), [category, specs, name, fa]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(name || 'iliana-lift').replace(/[^\p{L}\p{N}_-]+/gu, '-')}-sheet.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const print = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(name || 'Iliana Lift')}</title><style>@page{size:A3 landscape;margin:0}html,body{margin:0}svg{display:block;width:420mm;height:297mm}</style></head><body>${svg}</body></html>`);
    win.document.close();
    win.focus();
    window.setTimeout(() => win.print(), 400);
  };
  return (
    <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-primary-950">{fa ? 'برگه نقشه (A3)' : 'Drawing sheet (A3)'}</h2>
          <p className="mt-1 text-sm text-slate-600">{fa ? 'پلان، مقطع، ابعاد، جدول مشخصات و عنوان‌بندی در یک برگه.' : 'Plan, section, dimensions, specification table and title block on one sheet.'}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={print} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#122f40] px-4 text-sm font-bold text-white"><Printer className="h-4 w-4" />{fa ? 'چاپ / PDF' : 'Print / PDF'}</button>
          <button type="button" onClick={download} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-bold text-slate-700"><Download className="h-4 w-4" />SVG</button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-2">
        <div className="min-w-[640px] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
    </section>
  );
}
