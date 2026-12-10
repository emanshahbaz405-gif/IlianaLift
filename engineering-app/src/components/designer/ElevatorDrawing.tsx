import { useLanguage } from '@/i18n/useLanguage';
import type { TranslationKey } from '@/i18n/translations';
import type { ElevatorCategory, Specs } from '@/lib/elevatorCatalog';
import { computeEstimates, getEstimate } from '@/lib/elevatorCalculations';

interface ElevatorDrawingProps {
  category: ElevatorCategory;
  specs: Specs;
}

const COLORS = {
  shaft: '#cbd5e1',
  shaftFill: '#f1f5f9',
  cabin: '#2d5c8a',
  cabinFill: '#3d74a8',
  counterweight: '#64748b',
  text: '#1b3350',
  accent: '#d4922a',
  door: '#1f3d5c',
  line: '#94a3b8',
};

const SCALE = 0.045;
const VIEW_HEIGHT = 420;

export function ElevatorDrawing({ category, specs }: ElevatorDrawingProps) {
  const { t, formatNumber } = useLanguage();

  if (category === 'escalator') return <EscalatorDrawing specs={specs} />;

  const estimates = computeEstimates(category, specs);
  const stops = Number(specs.stops ?? 0);
  const floorHeight = Number(specs.floorHeightMm ?? 3200);
  const cabinWidth = category === 'car_lift' ? Number(specs.platformWidthMm ?? 0) : Number(specs.cabinWidthMm ?? 0);
  const cabinDepth = category === 'car_lift' ? Number(specs.platformLengthMm ?? 0) : Number(specs.cabinDepthMm ?? 0);

  const travelHeight = getEstimate(estimates, 'travelHeight');
  const shaftWidth = getEstimate(estimates, 'shaftWidth');
  const pitDepth = getEstimate(estimates, 'pitDepth');
  const overhead = getEstimate(estimates, 'overheadHeight');

  const shaftW = Math.max(180, Math.min(220, shaftWidth * SCALE));
  const pitH = Math.max(20, pitDepth * SCALE * 0.3);
  const overheadH = Math.max(20, overhead * SCALE * 0.2);
  const travelH = Math.min(VIEW_HEIGHT - pitH - overheadH - 60, Math.max(120, travelHeight * SCALE * 0.06));

  const totalH = pitH + travelH + overheadH;
  const cabinH = Math.max(50, Math.min(travelH * 0.3, 90));
  const cabinW = Math.max(50, Math.min(shaftW - 50, cabinWidth * (shaftW / shaftWidth)));
  const cabinX = 30 + (shaftW - cabinW) / 2;
  const cabinY = 30 + overheadH + travelH * 0.4;

  const floorLines = [];
  for (let i = 0; i <= stops - 1; i++) {
    const y = 30 + overheadH + (travelH / Math.max(1, stops - 1)) * i;
    floorLines.push({ y, label: String(stops - i) });
  }

  return (
    <div className="space-y-6">
      <div className="card overflow-hidden p-4">
        <h4 className="mb-3 text-sm font-bold text-primary-900">{t('designer.sideView')}</h4>
        <svg viewBox={`0 0 ${shaftW + 120} ${totalH + 60}`} className="w-full" style={{ maxHeight: '480px' }}>
          <rect x="30" y="30" width={shaftW} height={totalH} fill={COLORS.shaftFill} stroke={COLORS.shaft} strokeWidth="2" rx="4" />
          <rect x="30" y={30 + overheadH} width={shaftW} height={travelH} fill="white" stroke={COLORS.line} strokeWidth="1" strokeDasharray="4 4" rx="2" />
          <rect x="30" y={30 + overheadH + travelH} width={shaftW} height={pitH} fill="#e2e8f0" stroke={COLORS.line} strokeWidth="1" rx="2" />

          {floorLines.map((fl) => (
            <g key={fl.label}>
              <line x1="30" y1={fl.y} x2={30 + shaftW} y2={fl.y} stroke={COLORS.line} strokeWidth="0.5" strokeDasharray="2 4" />
              <text x={shaftW + 42} y={fl.y + 4} fontSize="10" fill={COLORS.text} textAnchor="start">{fl.label}</text>
            </g>
          ))}

          <rect x={cabinX} y={cabinY} width={cabinW} height={cabinH} fill={COLORS.cabinFill} stroke={COLORS.cabin} strokeWidth="2" rx="3" />
          <rect x={cabinX + cabinW * 0.15} y={cabinY + 4} width={cabinW * 0.3} height={cabinH * 0.2} fill="white" opacity="0.3" rx="2" />
          <line x1={cabinX + cabinW} y1={cabinY + cabinH / 2} x2={30 + shaftW - 8} y2={cabinY + cabinH / 2} stroke={COLORS.line} strokeWidth="1" strokeDasharray="3 3" />

          <text x="30" y={20} fontSize="10" fill={COLORS.text}>{formatNumber(travelHeight)} mm</text>
          <text x={shaftW + 42} y={30 + overheadH + 4} fontSize="10" fill={COLORS.text}>{t('designer.pitDepth')}</text>
        </svg>
      </div>

      <div className="card overflow-hidden p-4">
        <h4 className="mb-3 text-sm font-bold text-primary-900">{t('designer.planView')}</h4>
        <svg viewBox="0 0 320 240" className="w-full" style={{ maxHeight: '280px' }}>
          <PlanDrawing category={category} cabinWidth={cabinWidth} cabinDepth={cabinDepth} shaftWidth={shaftWidth} shaftDepth={getEstimate(estimates, 'shaftDepth')} />
        </svg>
      </div>
    </div>
  );
}

function PlanDrawing({ category, cabinWidth, cabinDepth, shaftWidth, shaftDepth }: {
  category: ElevatorCategory;
  cabinWidth: number;
  cabinDepth: number;
  shaftWidth: number;
  shaftDepth: number;
}) {
  const { t } = useLanguage();
  const padding = 40;
  const maxW = 320 - padding * 2;
  const maxH = 240 - padding * 2;
  const ratio = Math.min(maxW / shaftWidth, maxH / shaftDepth);
  const sw = shaftWidth * ratio;
  const sd = shaftDepth * ratio;
  const cw = cabinWidth * ratio;
  const cd = cabinDepth * ratio;
  const ox = (320 - sw) / 2;
  const oy = (240 - sd) / 2;

  const doorWidth = Math.min(cw * 0.5, sw * 0.4);

  return (
    <g>
      <rect x={ox} y={oy} width={sw} height={sd} fill={COLORS.shaftFill} stroke={COLORS.shaft} strokeWidth="2" rx="3" />
      <rect x={ox + (sw - cw) / 2} y={oy + (sd - cd) / 2} width={cw} height={cd} fill={COLORS.cabinFill} stroke={COLORS.cabin} strokeWidth="2" rx="2" />
      <line x1={ox + (sw - cw) / 2 + cw} y1={oy + sd / 2} x2={ox + sw} y2={oy + sd / 2} stroke={COLORS.line} strokeWidth="1" strokeDasharray="3 3" />
      <rect x={ox + (sw - doorWidth) / 2} y={oy - 1} width={doorWidth} height="3" fill={COLORS.door} rx="1" />

      <text x={ox + sw / 2} y={oy - 8} fontSize="9" fill={COLORS.text} textAnchor="middle">{t('designer.shaftWidth')}: {shaftWidth}</text>
      <text x={ox + sw + 6} y={oy + sd / 2 + 3} fontSize="9" fill={COLORS.text} textAnchor="start">{shaftDepth}</text>
      <text x={ox + sw / 2} y={oy + sd / 2 + 3} fontSize="9" fill="white" textAnchor="middle">{category === 'car_lift' ? t('category.car_lift') : t('designer.cabinArea')}</text>
    </g>
  );
}

function EscalatorDrawing({ specs }: { specs: Specs }) {
  const { t, formatNumber } = useLanguage();
  const rise = Number(specs.riseMm ?? 4500);
  const angle = Number(specs.angleDeg ?? 30);
  const stepWidth = Number(specs.stepWidthMm ?? 800);
  const estimates = computeEstimates('escalator', specs);
  const length = getEstimate(estimates, 'escalatorLength');

  const radians = (angle * Math.PI) / 180;
  const horizontal = length * Math.cos(radians);
  const vertical = rise;

  const padX = 50;
  const padY = 40;
  const maxW = 520 - padX * 2;
  const maxH = 340 - padY * 2;
  const ratio = Math.min(maxW / horizontal, maxH / vertical);
  const w = horizontal * ratio;
  const h = vertical * ratio;

  const startX = padX;
  const startY = padY + h;
  const endX = startX + w;
  const endY = padY;

  const steps = [];
  const stepCount = Math.max(8, Math.floor(w / 18));
  for (let i = 0; i <= stepCount; i++) {
    const sx = startX + (w / stepCount) * i;
    const sy = startY - (h / stepCount) * i;
    steps.push(
      <line key={`step-${i}`} x1={sx} y1={sy} x2={sx} y2={sy + 8} stroke={COLORS.cabin} strokeWidth="1.5" />,
    );
  }

  return (
    <div className="space-y-6">
      <div className="card overflow-hidden p-4">
        <h4 className="mb-3 text-sm font-bold text-primary-900">{t('designer.sideView')}</h4>
        <svg viewBox={`0 0 ${520} ${340}`} className="w-full" style={{ maxHeight: '380px' }}>
          <line x1={startX} y1={startY} x2={endX} y2={endY} stroke={COLORS.cabin} strokeWidth="3" />
          {steps}
          <line x1={startX} y1={startY} x2={endX} y2={startY} stroke={COLORS.line} strokeWidth="1" strokeDasharray="4 4" />
          <line x1={endX} y1={endY} x2={endX} y2={startY} stroke={COLORS.line} strokeWidth="1" strokeDasharray="4 4" />

          <text x={endX + 8} y={(startY + endY) / 2} fontSize="11" fill={COLORS.text} textAnchor="start">
            {t('designer.escalatorRise')}: {formatNumber(rise)} mm
          </text>
          <text x={(startX + endX) / 2} y={startY + 24} fontSize="11" fill={COLORS.text} textAnchor="middle">
            {t('designer.escalatorLength')}: {formatNumber(length)} mm
          </text>
          <text x={(startX + endX) / 2} y={endY - 10} fontSize="10" fill={COLORS.accent} textAnchor="middle">
            {angle}°
          </text>
        </svg>
      </div>

      <div className="card overflow-hidden p-4">
        <h4 className="mb-3 text-sm font-bold text-primary-900">{t('designer.planView')}</h4>
        <svg viewBox="0 0 320 160" className="w-full" style={{ maxHeight: '200px' }}>
          <rect x="60" y="50" width="200" height={Math.max(20, stepWidth * 0.04)} fill={COLORS.shaftFill} stroke={COLORS.shaft} strokeWidth="2" rx="3" />
          <text x="160" y="42" fontSize="10" fill={COLORS.text} textAnchor="middle">
            {t('field.stepWidthMm')}: {formatNumber(stepWidth)} mm
          </text>
        </svg>
      </div>
    </div>
  );
}
