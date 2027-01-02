import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import {
  ESCALATOR_CHAIN_MANUFACTURER_PROFILES,
  applyEscalatorChainManufacturerProfile,
  solveEscalatorChainPose,
  type EscalatorTrackDefinition,
} from "../../engineering/mechanismKinematics";
import {
  updateEngineeringMechanism,
  type EngineeringProjectModel,
} from "../../engineering/engineeringProjectModel";

type Props = {
  project: EngineeringProjectModel;
  onProjectChange: Dispatch<SetStateAction<EngineeringProjectModel>>;
};

export default function EscalatorMechanismPanel({ project, onProjectChange }: Props) {
  const currentDefinition = project.mechanismDefinition?.kind === "escalator-chain"
    ? project.mechanismDefinition as EscalatorTrackDefinition
    : undefined;
  const [profileId, setProfileId] = useState(currentDefinition?.manufacturerProfileId ?? "");
  const [toothCount, setToothCount] = useState(currentDefinition ? String(currentDefinition.sprocketToothCount) : "");
  const [centerDistance, setCenterDistance] = useState(currentDefinition
    ? String(Math.hypot(currentDefinition.idlerSprocketCenter.x - currentDefinition.driveSprocketCenter.x, currentDefinition.idlerSprocketCenter.z - currentDefinition.driveSprocketCenter.z))
    : "");
  const [inclinationDeg, setInclinationDeg] = useState(currentDefinition
    ? String(Math.atan2(currentDefinition.idlerSprocketCenter.z - currentDefinition.driveSprocketCenter.z, currentDefinition.idlerSprocketCenter.x - currentDefinition.driveSprocketCenter.x) * 180 / Math.PI)
    : "");
  const [chainSpacing, setChainSpacing] = useState(currentDefinition ? String(currentDefinition.chainSpacingMm) : "");
  const [rollerAxleOffset, setRollerAxleOffset] = useState(currentDefinition ? String(currentDefinition.rollerAxleOffsetMm) : "");
  const [previewTravel, setPreviewTravel] = useState(project.mechanismDriverValue ?? 0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!currentDefinition) return;
    setProfileId(currentDefinition.manufacturerProfileId ?? "");
    setToothCount(String(currentDefinition.sprocketToothCount));
    setCenterDistance(String(Math.hypot(currentDefinition.idlerSprocketCenter.x - currentDefinition.driveSprocketCenter.x, currentDefinition.idlerSprocketCenter.z - currentDefinition.driveSprocketCenter.z)));
    setInclinationDeg(String(Math.atan2(currentDefinition.idlerSprocketCenter.z - currentDefinition.driveSprocketCenter.z, currentDefinition.idlerSprocketCenter.x - currentDefinition.driveSprocketCenter.x) * 180 / Math.PI));
    setChainSpacing(String(currentDefinition.chainSpacingMm));
    setRollerAxleOffset(String(currentDefinition.rollerAxleOffsetMm));
  }, [currentDefinition]);

  useEffect(() => {
    setPreviewTravel(project.mechanismDriverValue ?? 0);
  }, [project.mechanismDriverValue]);

  const selectedProfile = ESCALATOR_CHAIN_MANUFACTURER_PROFILES.find(profile => profile.id === profileId);
  const pose = useMemo(() => {
    if (!currentDefinition) return null;
    try {
      return solveEscalatorChainPose(currentDefinition, previewTravel);
    } catch {
      return null;
    }
  }, [currentDefinition, previewTravel]);

  const buildDefinition = (): EscalatorTrackDefinition => {
    if (!selectedProfile) throw new Error("ابتدا مدل زنجیر سازنده را انتخاب کنید.");
    const teeth = Number(toothCount);
    const centers = Number(centerDistance);
    const inclination = Number(inclinationDeg);
    const spacing = Number(chainSpacing);
    const axleOffset = Number(rollerAxleOffset);
    if (!Number.isInteger(teeth) || teeth < 6 || teeth % 2 !== 0) {
      throw new Error("تعداد دندانه باید عدد صحیح زوج و حداقل ۶ باشد؛ این محدودیت فعلی حل‌گر هندسی است، نه الزام سازنده.");
    }
    if (!Number.isFinite(centers) || centers <= 0) throw new Error("فاصله مرکز دو چرخ‌زنجیر باید مثبت باشد.");
    if (!Number.isFinite(inclination) || inclination < 0 || inclination >= 90) throw new Error("زاویه مسیر باید از ۰ تا کمتر از ۹۰ درجه باشد.");
    if (!Number.isFinite(spacing) || spacing <= 0) throw new Error("فاصله دو رشته زنجیر باید مثبت باشد.");
    if (!Number.isFinite(axleOffset) || axleOffset < 0) throw new Error("آفست محور رولر باید صفر یا مثبت باشد.");
    const angle = inclination * Math.PI / 180;
    return applyEscalatorChainManufacturerProfile({
      kind: "escalator-chain",
      closedPath: [],
      generateFromSprocketCenters: true,
      chainPitchMm: selectedProfile.pitchMm,
      sprocketToothCount: teeth,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: centers * Math.cos(angle), y: 0, z: centers * Math.sin(angle) },
      chainSpacingMm: spacing,
      rollerAxleOffsetMm: axleOffset,
    }, selectedProfile.id);
  };

  const handleApply = () => {
    try {
      const definition = buildDefinition();
      onProjectChange(current => updateEngineeringMechanism(current, definition, 0));
      setPreviewTravel(0);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  const handleApplyTravel = () => {
    if (!currentDefinition) return;
    onProjectChange(current => current.mechanismDefinition?.kind === "escalator-chain"
      ? updateEngineeringMechanism(current, current.mechanismDefinition as EscalatorTrackDefinition, previewTravel)
      : current);
  };

  const pitchCircleDiameter = selectedProfile && Number.isInteger(Number(toothCount)) && Number(toothCount) >= 6
    ? selectedProfile.pitchMm / Math.sin(Math.PI / Number(toothCount))
    : undefined;

  return (
    <section className="mt-4 space-y-4 rounded-xl border border-sky-200 bg-white p-4 shadow-sm">
      <div>
        <h2 className="text-base font-bold text-slate-900">مدل زنجیر، چرخ‌زنجیر و حرکت مکانیزم</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          این پنل پروفیل مرجع سازنده را به مدل مرکزی پروژه وصل می‌کند. مسیر گام زنجیر و پوش pin قابل محاسبه است؛
          تا دریافت نقشهٔ تطبیق‌یافته، دندانهٔ نهایی چرخ‌زنجیر و سطوح ساخت تولید نمی‌شوند.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span className="font-medium">مدل زنجیر سازنده</span>
          <select className="w-full rounded-lg border border-slate-300 p-2" value={profileId} onChange={event => setProfileId(event.currentTarget.value)}>
            <option value="">انتخاب مدل</option>
            {ESCALATOR_CHAIN_MANUFACTURER_PROFILES.map(profile => (
              <option key={profile.id} value={profile.id}>{profile.manufacturer} · {profile.designation}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">تعداد دندانهٔ هر چرخ‌زنجیر</span>
          <input className="w-full rounded-lg border border-slate-300 p-2" type="number" min="6" step="2" value={toothCount} placeholder="ورودی طراحی" onChange={event => setToothCount(event.currentTarget.value)} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">فاصلهٔ مرکز drive تا idler (mm)</span>
          <input className="w-full rounded-lg border border-slate-300 p-2" type="number" min="1" step="1" value={centerDistance} placeholder="ورودی طراحی" onChange={event => setCenterDistance(event.currentTarget.value)} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">زاویهٔ مسیر زنجیر (درجه)</span>
          <input className="w-full rounded-lg border border-slate-300 p-2" type="number" min="0" max="89.9" step="0.1" value={inclinationDeg} placeholder="ورودی طراحی" onChange={event => setInclinationDeg(event.currentTarget.value)} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">فاصلهٔ دو رشتهٔ زنجیر (mm)</span>
          <input className="w-full rounded-lg border border-slate-300 p-2" type="number" min="1" step="1" value={chainSpacing} placeholder="ورودی طراحی" onChange={event => setChainSpacing(event.currentTarget.value)} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">آفست محور رولر پله (mm)</span>
          <input className="w-full rounded-lg border border-slate-300 p-2" type="number" min="0" step="1" value={rollerAxleOffset} placeholder="ورودی طراحی" onChange={event => setRollerAxleOffset(event.currentTarget.value)} />
        </label>
      </div>
      {selectedProfile && (
        <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <div className="font-semibold text-slate-800">{selectedProfile.designation} · داده‌های منتشرشده</div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div><span className="text-slate-500">گام</span><div className="font-semibold">{selectedProfile.pitchMm} mm</div></div>
            <div><span className="text-slate-500">رولر</span><div className="font-semibold">Ø{selectedProfile.rollerDiameterMm} mm</div></div>
            <div><span className="text-slate-500">پین</span><div className="font-semibold">Ø{selectedProfile.pinDiameterMm} × {selectedProfile.pinLengthMaxMm} mm</div></div>
            <div><span className="text-slate-500">فاصلهٔ پله</span><div className="font-semibold">{selectedProfile.stepDistanceMm} mm / {selectedProfile.linksPerStepPitch} pitches</div></div>
            <div><span className="text-slate-500">ضخامت صفحه</span><div className="font-semibold">{selectedProfile.plateThicknessMm} mm</div></div>
            <div><span className="text-slate-500">حداقل مقاومت کششی</span><div className="font-semibold">{selectedProfile.minimumBreakingLoadKN} kN</div></div>
            <div><span className="text-slate-500">نوع اتصال</span><div className="font-semibold">{selectedProfile.attachmentType ?? "در جدول درج نشده"}</div></div>
            <div><span className="text-slate-500">دایرهٔ گام چرخ‌زنجیر</span><div className="font-semibold">{pitchCircleDiameter ? pitchCircleDiameter.toFixed(2) + " mm" : "پس از تعیین تعداد دندانه"}</div></div>
          </div>
          <p className="mt-3 text-amber-800">{selectedProfile.bushDimensionNote}</p>
          <p className="mt-1 text-amber-800">{selectedProfile.assemblyLimitations}</p>
          <p className="mt-1 text-xs text-slate-500">Qmin حداقل نیروی شکست زنجیر است، نه بار مجاز کاری؛ ضریب ایمنی، خستگی و بار ضربه‌ای جداگانه باید بررسی شوند.</p>
          <a className="mt-2 inline-block text-sky-700 underline" href={selectedProfile.sourceUrl} target="_blank" rel="noreferrer">مشاهدهٔ کاتالوگ سازنده</a>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="rounded-lg bg-[#092b46] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40" disabled={!selectedProfile || !toothCount || !centerDistance || !inclinationDeg || !chainSpacing || !rollerAxleOffset} onClick={handleApply}>
          اعمال مدل مکانیزم به پروژه
        </button>
        {currentDefinition && (
          <span className="text-xs text-slate-500">مدل مکانیزم به پروژه متصل است؛ حرکت از روی مسیر گام بازسازی می‌شود.</span>
        )}
      </div>
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {pose && (
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <div className="flex flex-wrap gap-4 text-sm">
            <span>طول حلقه: <strong>{pose.pathLengthMm.toFixed(2)} mm</strong></span>
            <span>تعداد لینک: <strong>{pose.linkCount}</strong></span>
            <span>حرکت فعلی: <strong>{pose.chainTravelMm.toFixed(2)} mm</strong></span>
            <span>درگیری دندانه: <strong>تأییدنشده</strong></span>
          </div>
          <label className="block space-y-1 text-sm">
            <span>حرکت زنجیر در مسیر بسته (mm)</span>
            <input className="w-full" type="range" min="0" max={Math.max(1, pose.pathLengthMm)} step={Math.max(0.1, pose.pathLengthMm / 300)} value={Math.min(pose.pathLengthMm, previewTravel)} onChange={event => setPreviewTravel(Number(event.currentTarget.value))} />
          </label>
          <button type="button" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700" onClick={handleApplyTravel}>
            اعمال موقعیت حرکت به پروژه
          </button>
        </div>
      )}
    </section>
  );
}
