import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { CATEGORY_FIELDS, type ElevatorCategory, type Specs } from '@/lib/elevatorCatalog';
import { SpecsForm } from '@/components/designer/SpecsForm';

interface GuidedSpecsFormProps {
  category: ElevatorCategory;
  specs: Specs;
  onChange: (key: string, value: string | number) => void;
  issues: Map<string, 'required' | 'range'>;
  /** Already-saved projects open with every step visible. */
  startUnlocked: boolean;
}

const SYSTEMS = [
  { id: 'geared', drive: 'geared', arrangement: 'machine_room', fa: 'کششی با گیربکس', en: 'Traction · geared', noteFa: 'موتور و گیربکس در موتورخانه؛ مناسب سرعت‌های پایین و متوسط.', noteEn: 'Geared machine in a machine room; low to medium speeds.' },
  { id: 'gearless', drive: 'gearless', arrangement: 'machine_room', fa: 'کششی گیرلس', en: 'Traction · gearless', noteFa: 'موتور بدون گیربکس با موتورخانه؛ روان‌تر و کم‌صداتر.', noteEn: 'Gearless machine with machine room; smoother and quieter.' },
  { id: 'mrl', drive: 'gearless', arrangement: 'mrl', fa: 'کششی MRL (بدون موتورخانه)', en: 'Traction · MRL', noteFa: 'موتور گیرلس داخل چاه؛ نیازی به موتورخانه نیست.', noteEn: 'Gearless machine inside the shaft; no machine room.' },
  { id: 'hydraulic', drive: 'hydraulic', arrangement: 'machine_room', fa: 'هیدرولیک', en: 'Hydraulic', noteFa: 'جک و پمپ روغن؛ مناسب ارتفاع کم و بار سنگین.', noteEn: 'Jack and oil pump; suited to low rise and heavy loads.' },
] as const;

const GROUPS = [
  { id: 'basic', fa: 'اطلاعات پایه', en: 'Basic data', keys: ['persons', 'loadKg', 'stops', 'floorHeightMm', 'speedMps', 'platformLengthMm', 'platformWidthMm'] },
  { id: 'shaft', fa: 'چاه و کابین', en: 'Shaft and car', keys: ['cabinWidthMm', 'cabinDepthMm', 'cabinHeightMm', 'doorType', 'doorWidthMm', 'finish', 'pitDepthMm', 'overheadHeightMm', 'shaftClearanceWidthMm', 'shaftClearanceDepthMm'] },
  { id: 'drive', fa: 'اطلاعات محرک و محاسبه', en: 'Drive and calculation data', keys: ['carMassKg', 'balanceRatio', 'efficiencyPercent', 'serviceFactor'] },
] as const;

export function GuidedSpecsForm({ category, specs, onChange, issues, startUnlocked }: GuidedSpecsFormProps) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const available = new Set(CATEGORY_FIELDS[category].map((field) => field.key as string));
  const hasDriveChoice = available.has('driveType');
  const driveType = String(specs.driveType ?? '');
  const arrangement = String(specs.arrangement ?? '');
  const selected = SYSTEMS.find((system) => system.drive === driveType && system.arrangement === arrangement)?.id ?? SYSTEMS.find((system) => system.drive === driveType)?.id;
  const [unlocked, setUnlocked] = useState(startUnlocked ? GROUPS.length : 1);

  const groups = GROUPS.map((group) => ({
    ...group,
    keys: group.keys.filter((key) => available.has(key) && !(key === 'balanceRatio' && driveType === 'hydraulic')),
  })).filter((group) => group.keys.length > 0);
  const BackIcon = fa ? ArrowRight : ArrowLeft;

  const pick = (system: (typeof SYSTEMS)[number]) => {
    onChange('driveType', system.drive);
    onChange('arrangement', system.arrangement);
  };

  return (
    <div className="space-y-8">
      {hasDriveChoice && (
        <div>
          <h4 className="mb-3 text-sm font-extrabold text-primary-950">{fa ? '۱) نوع سیستم آسانسور' : '1) Lift system'}</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {SYSTEMS.map((system) => (
              <button key={system.id} type="button" onClick={() => pick(system)} aria-pressed={selected === system.id} className="rounded-xl border-2 border-slate-200 bg-white p-4 text-start transition hover:border-[#c7a46b] aria-pressed:border-[#b58b51] aria-pressed:bg-[#fbf8f2]">
                <span className="flex items-center justify-between gap-2 text-sm font-extrabold text-[#142b39]">{fa ? system.fa : system.en}{selected === system.id && <CheckCircle2 className="h-4 w-4 text-[#9b7541]" />}</span>
                <span className="mt-1 block text-xs leading-6 text-slate-600">{fa ? system.noteFa : system.noteEn}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {groups.map((group, index) => {
        if (index >= unlocked) return null;
        const blocking = group.keys.some((key) => issues.has(key));
        const isLast = index === groups.length - 1;
        return (
          <div key={group.id}>
            <h4 className="mb-3 text-sm font-extrabold text-primary-950">{`${hasDriveChoice ? index + 2 : index + 1}) ${fa ? group.fa : group.en}`}</h4>
            <SpecsForm category={category} specs={specs} onChange={onChange} issues={issues} fieldKeys={group.keys} />
            {index === unlocked - 1 && !isLast && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="button" disabled={blocking} onClick={() => setUnlocked(index + 2)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#122f40] px-5 text-sm font-bold text-white disabled:opacity-50">
                  {fa ? 'ادامه: ' : 'Next: '}{fa ? groups[index + 1].fa : groups[index + 1].en}<BackIcon className="h-4 w-4 rotate-180" />
                </button>
                {blocking && <span className="text-xs font-semibold text-rose-600">{fa ? 'ابتدا مقادیر نامعتبر این بخش را اصلاح کنید.' : 'Fix the invalid values in this step first.'}</span>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
