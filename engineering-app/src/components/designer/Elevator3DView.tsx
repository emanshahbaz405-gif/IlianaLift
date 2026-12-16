import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import type { ElevatorCategory, Specs } from '@/lib/elevatorCatalog';
import { computeEstimates, getEstimate } from '@/lib/elevatorCalculations';

type Vec = [number, number, number];
interface Box { min: Vec; max: Vec; fill: string; stroke: string; label?: string }

const num = (value: unknown, fallback = 0) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? n : fallback; };

function corners(box: Box): Vec[] {
  const [x0, y0, z0] = box.min, [x1, y1, z1] = box.max;
  return [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
}
const FACES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];

export function build3dSvg(category: ElevatorCategory, specs: Specs, angleDeg: number, floorIndex: number, fa: boolean): string {
  if (category === 'escalator') return '';
  const est = computeEstimates(category, specs);
  const shaftW = getEstimate(est, 'shaftWidth') || 1800;
  const shaftD = getEstimate(est, 'shaftDepth') || 2000;
  const pit = getEstimate(est, 'pitDepth') || 1200;
  const over = getEstimate(est, 'overheadHeight') || 3600;
  const stops = Math.max(2, Math.round(num(specs.stops, 2)));
  const travel = getEstimate(est, 'travelHeight') || num(specs.floorHeightMm, 3000) * (stops - 1);
  const total = pit + travel + over;
  const cabW = num(category === 'car_lift' ? specs.platformWidthMm : specs.cabinWidthMm, 1100);
  const cabD = num(category === 'car_lift' ? specs.platformLengthMm : specs.cabinDepthMm, 1400);
  const cabH = category === 'car_lift' ? 300 : num(specs.cabinHeightMm, 2200);
  const hydraulic = specs.driveType === 'hydraulic';
  const mrl = specs.arrangement === 'mrl' && !hydraulic;
  const level = pit + (travel * Math.min(Math.max(floorIndex, 0), stops - 1)) / (stops - 1);
  const cabX = (shaftW - cabW) / 2, cabY = Math.max(0, shaftD - cabD - 120);

  const boxes: Box[] = [{ min: [cabX, cabY, level], max: [cabX + cabW, cabY + cabD, level + cabH], fill: '#bcd3e6', stroke: '#2d5c8a', label: fa ? 'کابین' : 'Car' }];
  const sideGap = (shaftW - cabW) / 2;
  if (hydraulic) {
    boxes.push({ min: [Math.max(40, sideGap / 2 - 60), cabY + cabD / 2 - 60, 0], max: [Math.max(40, sideGap / 2 - 60) + 120, cabY + cabD / 2 + 60, level + 200], fill: '#f3d9a4', stroke: '#b9770e', label: fa ? 'جک' : 'Jack' });
  } else {
    const cwH = Math.max(cabH, 2200);
    const cwLow = Math.max(0, pit + travel - (level - pit) - cwH);
    const useSide = sideGap >= 200;
    boxes.push(useSide
      ? { min: [30, cabY + cabD / 2 - 450, cwLow], max: [30 + Math.min(150, sideGap - 60), cabY + cabD / 2 + 450, cwLow + cwH], fill: '#d9d9d9', stroke: '#555', label: fa ? 'وزنه' : 'C/W' }
      : { min: [shaftW / 2 - 450, shaftD - 140, cwLow], max: [shaftW / 2 + 450, shaftD - 30, cwLow + cwH], fill: '#d9d9d9', stroke: '#555', label: fa ? 'وزنه' : 'C/W' });
    if (mrl) boxes.push({ min: [shaftW - 420, shaftD - 420, total - over + 100], max: [shaftW - 60, shaftD - 60, total - over + 560], fill: '#c8e6c9', stroke: '#2e7d32', label: fa ? 'ماشین (MRL)' : 'Machine (MRL)' });
    else boxes.push({ min: [shaftW / 2 - 400, shaftD / 2 - 300, total], max: [shaftW / 2 + 400, shaftD / 2 + 300, total + 800], fill: '#c8e6c9', stroke: '#2e7d32', label: fa ? 'موتورخانه' : 'Machine room' });
  }

  const zk = Math.min(1, (3.5 * Math.max(shaftW, shaftD)) / total);
  const th = (angleDeg * Math.PI) / 180, el = (28 * Math.PI) / 180;
  const cx = shaftW / 2, cy = shaftD / 2;
  const project = ([x, y, z]: Vec): [number, number, number] => {
    const dx = x - cx, dy = y - cy;
    const xr = dx * Math.cos(th) - dy * Math.sin(th), yr = dx * Math.sin(th) + dy * Math.cos(th);
    return [xr, -(z * zk * Math.cos(el) + yr * Math.sin(el)), yr];
  };
  const shaft: Box = { min: [0, 0, 0], max: [shaftW, shaftD, total], fill: 'none', stroke: '#1b3350' };
  const all = [shaft, ...boxes].flatMap(corners).map(project);
  const minX = Math.min(...all.map((p) => p[0])), maxX = Math.max(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1])), maxY = Math.max(...all.map((p) => p[1]));
  const W = 800, H = 560, pad = 40;
  const s = Math.min((W - pad * 2) / (maxX - minX || 1), (H - pad * 2) / (maxY - minY || 1));
  const offX = (W - (maxX - minX) * s) / 2;
  const sc = ([x, y, z]: Vec) => { const p = project([x, y, z]); return [offX + (p[0] - minX) * s, pad + (p[1] - minY) * s, p[2]] as const; };
  const pt = (p: readonly [number, number, number]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

  const out: string[] = [];
  // Shaft: back faces first, then floors, then equipment, then front faces lightly.
  const shaftC = corners(shaft).map(sc);
  const shaftFaces = FACES.map((face) => ({ face, depth: face.reduce((sum, i) => sum + shaftC[i][2], 0) / 4 })).sort((a, b) => b.depth - a.depth);
  shaftFaces.slice(0, 3).forEach(({ face }) => out.push(`<polygon points="${face.map((i) => pt(shaftC[i])).join(' ')}" fill="#eef2f6" fill-opacity=".6" stroke="#9fb0c0" stroke-width="1"/>`));
  for (let i = 0; i < stops; i += 1) {
    const z = pit + (travel * i) / (stops - 1);
    const q = [[0, 0], [shaftW, 0], [shaftW, shaftD], [0, shaftD]].map(([x, y]) => pt(sc([x, y, z]))).join(' ');
    out.push(`<polygon points="${q}" fill="${i === floorIndex ? '#f6e7c8' : 'none'}" fill-opacity=".5" stroke="${i === floorIndex ? '#b58b51' : '#94a3b8'}" stroke-width="${i === floorIndex ? 1.6 : 0.7}" stroke-dasharray="${i === floorIndex ? '' : '4 3'}"/>`);
  }
  boxes.forEach((box) => {
    const c = corners(box).map(sc);
    FACES.map((face) => ({ face, depth: face.reduce((sum, i) => sum + c[i][2], 0) / 4 })).sort((a, b) => b.depth - a.depth)
      .forEach(({ face }) => out.push(`<polygon points="${face.map((i) => pt(c[i])).join(' ')}" fill="${box.fill}" fill-opacity=".92" stroke="${box.stroke}" stroke-width="1"/>`));
    if (box.label) { const top = sc([(box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2, box.max[2]]); out.push(`<text x="${top[0].toFixed(1)}" y="${(top[1] - 6).toFixed(1)}" font-size="13" font-weight="700" text-anchor="middle" fill="#142b39">${box.label}</text>`); }
  });
  shaftFaces.slice(3).forEach(({ face }) => out.push(`<polygon points="${face.map((i) => pt(shaftC[i])).join(' ')}" fill="none" stroke="#1b3350" stroke-width="1.2"/>`));
  out.push(`<text x="16" y="${H - 14}" font-size="12" fill="#64748b">${fa ? `چاه ${Math.round(shaftW)}×${Math.round(shaftD)} · ارتفاع کل ${Math.round(total)} میلی‌متر${zk < 1 ? ' · ارتفاع در نما فشرده شده' : ''}` : `Shaft ${Math.round(shaftW)}×${Math.round(shaftD)} · total height ${Math.round(total)} mm${zk < 1 ? ' · height compressed in view' : ''}`}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Vazirmatn, Tahoma, Arial, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${out.join('')}</svg>`;
}

export function Elevator3DView({ category, specs }: { category: ElevatorCategory; specs: Specs }) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const [angle, setAngle] = useState(35);
  const [floor, setFloor] = useState(0);
  const stops = Math.max(2, Math.round(num(specs.stops, 2)));
  const svg = useMemo(() => build3dSvg(category, specs, angle, Math.min(floor, stops - 1), fa), [category, specs, angle, floor, stops, fa]);
  if (category === 'escalator') return null;
  const download = () => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'iliana-lift-3d.svg'; link.click(); URL.revokeObjectURL(url);
  };
  return (
    <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-primary-950">{fa ? 'نمای سه‌بعدی چاه' : '3D shaft view'}</h2>
          <p className="mt-1 text-sm text-slate-600">{fa ? 'چاه، کابین، وزنه تعادل یا جک، و محل ماشین بر اساس مشخصات واردشده. با لغزنده بچرخانید و طبقه را عوض کنید.' : 'Shaft, car, counterweight or jack and machine position from your specification. Rotate and change the floor with the sliders.'}</p>
        </div>
        <button type="button" onClick={download} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-bold text-slate-700"><Download className="h-4 w-4" />SVG</button>
      </div>
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-slate-600">{fa ? 'چرخش' : 'Rotation'}: {angle}°<input type="range" min={0} max={359} value={angle} onChange={(event) => setAngle(Number(event.target.value))} className="mt-2 w-full" /></label>
        <label className="block text-xs font-semibold text-slate-600">{fa ? 'طبقه کابین' : 'Car floor'}: {Math.min(floor, stops - 1) + 1}<input type="range" min={0} max={stops - 1} value={Math.min(floor, stops - 1)} onChange={(event) => setFloor(Number(event.target.value))} className="mt-2 w-full" /></label>
      </div>
    </section>
  );
}
