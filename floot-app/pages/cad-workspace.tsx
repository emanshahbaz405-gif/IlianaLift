import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import styles from "./cad-workspace.module.css";
import editorStyles from "./cad-editor.module.css";
import type { LiftDesignInput } from "../helpers/liftDesignEngine";
import { exportCadDxf, createLibraryPart, LIFT_PART_LIBRARY, validateCadAssembly, type CadPart, type CadPartKind, type LiftCadModel } from "../helpers/liftCadCore";
import { createEngineeringProject, deriveEngineeringProject, updateEngineeringParameters, updateEngineeringProjectName, updateEngineeringPart, addEngineeringPart, removeEngineeringPart, DEFAULT_ELEVATOR_PARAMETERS, serializeEngineeringProject, ENGINEERING_COMPONENT_LIBRARY } from "../helpers/engineeringProjectModel";
import type { LiftDesignResult } from "../helpers/liftDesignEngine";
import { getEngineeringProjects } from "../endpoints/engineering/projects_GET.schema";
import { postSaveEngineeringProject } from "../endpoints/engineering/projects_POST.schema";
import { parseEngineeringProjectModel } from "../helpers/engineeringProjectModel";
import { toast } from "../helpers/toast";
import EngineeringViewport from "../components/EngineeringViewport";
import CadConstraintPanel from "../components/CadConstraintPanel";
import { updateEngineeringConstraints } from "../helpers/engineeringProjectModel";

type Drawing = "plan" | "elevation" | "iso";
export default function CadWorkspacePage() {
  const [engineeringProject,setEngineeringProject] = useState(()=>createEngineeringProject("elevator"));
  const input = engineeringProject.parameters as LiftDesignInput;
  const revision = engineeringProject.revision;
  const [drawing,setDrawing] = useState<Drawing>("plan");
  const project = engineeringProject.name;
  const [selected,setSelected] = useState("car-main");
  const queryClient = useQueryClient();
  const projectsQuery = useQuery({ queryKey: ["engineering", "projects"], queryFn: getEngineeringProjects });
  const saveMutation = useMutation({ mutationFn: postSaveEngineeringProject, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["engineering", "projects"] }); toast.success("پروژه مهندسی در حساب شما ذخیره شد."); }, onError: error => toast.error(error instanceof Error ? error.message : "ذخیره پروژه انجام نشد.") });
  const derived = useMemo(()=>deriveEngineeringProject(engineeringProject),[engineeringProject]);
  const baseModel = derived.elevatorCadModel!;
  const model: LiftCadModel = baseModel;
  const svg = derived.drawings[drawing==="iso"?"isometric":drawing];
  const issues = useMemo(()=>validateCadAssembly(model),[model]);
  const calculation = derived.calculation as LiftDesignResult;
  const update = (key:keyof LiftDesignInput,value:number|string) => { setEngineeringProject(old=>updateEngineeringParameters(old,{[key]:value} as Partial<LiftDesignInput>)); };
  const field = (label:string,key:keyof LiftDesignInput,unit:string,step=1) => <label className={styles.field} key={key}><span>{label}<small>{unit}</small></span><input type="number" step={step} value={Number(input[key])} onChange={e=>update(key,Number(e.target.value))}/></label>;
  const download = (name:string,content:string,type:string) => { const url=URL.createObjectURL(new Blob([content],{type})); const a=document.createElement("a"); a.href=url; a.download=name; a.click(); URL.revokeObjectURL(url); };
  const partCounts = (kind:string) => model.parts.filter(p=>p.kind===kind).length;
  const selectedPart = model.parts.find(p=>p.id===selected);
  const editSelected = (key:keyof CadPart,value:string|number) => { if(!selectedPart || !selectedPart.editable) return; setEngineeringProject(old=>updateEngineeringPart(old,selected,{[key]:value})); };
  const addPart = (kind:CadPartKind) => { const part=createLibraryPart(kind,model,revision+engineeringProject.additionalParts.length+1); setEngineeringProject(old=>addEngineeringPart(old,part)); setSelected(part.id); };
  const removeSelected = () => { if(!selectedPart?.editable || !engineeringProject.additionalParts.some(p=>p.id===selected)) return; setEngineeringProject(old=>removeEngineeringPart(old,selected)); setSelected("car-main"); };
  return <main className={styles.app} dir="rtl">
    <header className={styles.header}><a href="/" className={styles.brand}>ILIANA<span>LIFT</span></a><div><b>مرکز طراحی و مهندسی آسانسور</b><small>ELEVATOR DESIGN & ENGINEERING CENTER · REV {revision}</small></div><nav className="flex flex-wrap gap-2"><a className="rounded border px-3 py-2 text-xs" href="/engineering-lab">مرکز طراحی</a><a className="rounded border border-amber-600 bg-amber-50 px-3 py-2 text-xs" href="/escalator-workspace">طراحی پله‌برقی</a></nav></header>
    <section className={styles.title}><div><span>ENGINEERING / CAD WORKSPACE</span><h1>محیط مدل‌سازی و نقشه‌کشی آسانسور</h1><p>مدل داده مرکزی نسخه ۲؛ محاسبات و نماها از یک منبع پارامتریک مشتق می‌شوند.</p></div><div className="grid gap-2"><label>نام پروژه<input value={project} onChange={e=>setEngineeringProject(old=>updateEngineeringProjectName(old,e.target.value))}/></label><div className="flex flex-wrap gap-2"><button className="rounded bg-slate-800 px-3 py-2 text-xs text-white" disabled={saveMutation.isPending} onClick={()=>saveMutation.mutate({project:engineeringProject})}>{saveMutation.isPending?"در حال ذخیره…":"ذخیره در حساب"}</button><select className="rounded border px-2 py-2 text-xs" defaultValue="" onChange={event=>{const saved=projectsQuery.data?.projects.find(item=>item.id===event.target.value);if(saved){try{setEngineeringProject(parseEngineeringProjectModel(saved.specs,"elevator"));setSelected("car-main");toast.success("پروژه بارگذاری شد.");}catch(error){toast.error(error instanceof Error?error.message:"بارگذاری پروژه ناموفق بود.");}}event.target.value="";}}><option value="">بارگذاری پروژه ذخیره‌شده</option>{(projectsQuery.data?.projects||[]).filter(item=>item.category!=="escalator").map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div></div></section>
    <div className={styles.layout}>
      <aside className={styles.panel}><h2>پارامترهای مدل</h2><div className={styles.sectionLabel}>سیستم و حرکت</div>
        <label className={styles.field}><span>کاربری</span><select value={input.system} onChange={e=>update("system",e.target.value)}><option value="passenger">مسافربر</option><option value="freight">باربر</option><option value="hospital">بیمارستانی</option><option value="panoramic">پانوراما</option><option value="home">خانگی</option><option value="car_lift">خودروبر</option><option value="industrial">صنعتی</option></select></label>
        <label className={styles.field}><span>محرکه</span><select value={input.drive} onChange={e=>update("drive",e.target.value)}><option value="traction">کششی</option><option value="hydraulic">هیدرولیک</option></select></label>
        <div className={styles.fields}>{field("تعداد توقف","floors","طبقه")}{field("ارتفاع مسیر","travelMm","mm")}{field("سرعت نامی","speedMs","m/s",.1)}{field("ظرفیت هدف","ratedPersons","نفر")}</div>
        <div className={styles.sectionLabel}>ابعاد اصلی · mm</div><div className={styles.fields}>{field("عرض چاه","shaftWidthMm","mm")}{field("عمق چاه","shaftDepthMm","mm")}{field("عرض کابین","carWidthMm","mm")}{field("عمق کابین","carDepthMm","mm")}{field("عرض درب","doorWidthMm","mm")}{field("چاهک","pitMm","mm")}{field("اورهد","overheadMm","mm")}</div>
        <div className={styles.sectionLabel}>جرم و محرکه</div><div className={styles.fields}>{field("جرم کابین خالی","carMassKg","kg")}{field("ضریب تعادل","balanceFactor","0–1",.01)}{field("بازده فرضی","efficiency","0–1",.01)}</div>
        <button className={styles.reset} onClick={()=>setEngineeringProject(old=>updateEngineeringParameters(old,DEFAULT_ELEVATOR_PARAMETERS))}>بازنشانی پارامترها</button>
      </aside>
      <section className={styles.panel}><div className={styles.drawingHead}><div><span>MODEL SPACE / {drawing.toUpperCase()}</span><h2>{drawing==="plan"?"پلان افقی":drawing==="elevation"?"مقطع قائم":"نمای ایزومتریک"}</h2></div><div className={styles.tabs}><button className={drawing==="plan"?styles.active:""} onClick={()=>setDrawing("plan")}>پلان 2D</button><button className={drawing==="elevation"?styles.active:""} onClick={()=>setDrawing("elevation")}>مقطع</button><button className={drawing==="iso"?styles.active:""} onClick={()=>setDrawing("iso")}>ایزومتریک</button></div></div>
        {drawing==="iso"?<EngineeringViewport parts={derived.parts} equipmentType="elevator" bounds={derived.bounds} selectedPartId={selected} onSelectPart={setSelected} onTransformPart={(id,patch)=>setEngineeringProject(old=>updateEngineeringPart(old,id,patch))}/>:<div className={styles.canvas} dangerouslySetInnerHTML={{__html:svg}}/>}<div className={styles.drawingActions}><button onClick={()=>download(`${project}-plan.dxf`,exportCadDxf(model),"application/dxf")}>خروجی CAD · DXF</button><button onClick={()=>download(`${project}-${drawing}.svg`,svg,"image/svg+xml")} disabled={drawing==="iso"}>خروجی SVG</button><button onClick={()=>download(`${project}-model.json`,serializeEngineeringProject(engineeringProject),"application/json")}>ذخیره مدل مرکزی پارامتریک JSON</button></div>
        <div className={styles.modelMeta}><span>واحد: mm</span><span>اجزای مدل: {model.parts.length}</span><span>ابعاد چاه: {model.bounds.width} × {model.bounds.depth}</span><span>ارتفاع کل: {model.bounds.height} mm</span></div>
      </section>
    </div>
    <section className={styles.panel}><div className={styles.drawingHead}><div><span>LIVE ENGINEERING CALCULATION / REV {revision}</span><h2>گزارش محاسبات زنده مدل مرکزی</h2></div><b>{calculation.valid?"INPUTS VALID":"REVIEW INPUTS"}</b></div><div className="grid grid-cols-2 gap-3 md:grid-cols-5">{[["بار نامی تخمینی",`${calculation.ratedLoadKg.toFixed(0)} kg`],["مساحت کابین",`${calculation.carAreaM2.toFixed(2)} m²`],["زمان حرکت ایده‌آل",`${calculation.idealTravelSeconds.toFixed(1)} s`],["جرم وزنه تعادل",`${calculation.counterweightMassEstimateKg.toFixed(0)} kg`],["توان ماندگار تخمینی",`${calculation.steadyStatePowerEstimateKw.toFixed(2)} kW`]].map(([label,value])=><div key={label} className="rounded border bg-slate-50 p-3"><small className="block text-slate-500">{label}</small><b className="mt-1 block">{value}</b></div>)}</div>{calculation.errors.map((message,index)=><p key={`e${index}`} className="mt-2 rounded bg-red-50 p-2 text-sm text-red-800">خطا: {message}</p>)}{calculation.warnings.map((message,index)=><p key={`w${index}`} className="mt-2 rounded bg-amber-50 p-2 text-sm text-amber-900">هشدار: {message}</p>)}</section>
    <section className={styles.panel}><div className={styles.drawingHead}><div><span>PARAMETRIC ASSEMBLY / COMPONENT LIBRARY</span><h2>درخت قطعات و کتابخانه اولیه</h2></div><b>{model.parts.length} INSTANCES</b></div><div className={styles.partsGrid}>{ENGINEERING_COMPONENT_LIBRARY.filter(item=>item.equipmentType==="elevator").map(item=><button key={item.kind} className={`${styles.partCard} ${model.parts.some(p=>p.kind===item.kind)?styles.partPresent:""}`} onClick={()=>setSelected(model.parts.find(p=>p.kind===item.kind)?.id||item.kind)}><b>{item.nameFa}</b><span>{item.descriptionFa}</span><small>{partCounts(item.kind)} نمونه · {item.material}</small></button>)}</div>
      <div className={editorStyles.libraryTools}><b>افزودن قطعه از کتابخانه</b><div>{LIFT_PART_LIBRARY.filter(item=>item.kind!=="shaft").map(item=><button key={item.kind} onClick={()=>addPart(item.kind)}>{item.nameFa} +</button>)}</div></div>
      <div className={styles.tree}><b>ساختار اسمبلی فعلی · انتخاب قطعه برای ویرایش</b>{model.parts.map(part=><button key={part.id} className={selected===part.id?styles.partSelected:""} onClick={()=>setSelected(part.id)}><span>{part.id}</span><strong>{part.name}</strong><small>{part.width} × {part.depth} × {part.height} mm</small></button>)}</div>
      {selectedPart && <div className={editorStyles.editor}><div><b>ویرایش مشخصات قطعه</b><small>{selectedPart.id} · {selectedPart.editable?"قابل ویرایش":"مرجع قفل‌شده"}</small></div><div className={editorStyles.editorGrid}><label>نام قطعه<input value={selectedPart.name} disabled={!selectedPart.editable} onChange={e=>editSelected("name",e.target.value)}/></label>{(["x","y","z","width","depth","height"] as const).map(key=><label key={key}>{key.toUpperCase()} · mm<input type="number" value={selectedPart[key]} disabled={!selectedPart.editable} onChange={e=>editSelected(key,Number(e.target.value))}/></label>)}<label>جنس / مشخصات<input value={selectedPart.material} disabled={!selectedPart.editable} onChange={e=>editSelected("material",e.target.value)}/></label></div>{engineeringProject.additionalParts.some(p=>p.id===selected)&&<button className={editorStyles.removePart} onClick={removeSelected}>حذف قطعه انتخاب‌شده</button>}</div>}
      <div className={editorStyles.constraintPanel}><b>کنترل قیود هندسی اسمبلی</b><span>{issues.length===0?"تعارض هندسی اولیه شناسایی نشد.":`${issues.length} مورد نیازمند بررسی`}</span>{issues.map((issue,i)=><p key={`${issue.partId}-${i}`} data-severity={issue.severity}><strong>{issue.severity==="error"?"خطا":"هشدار"} · {issue.partId||"مدل"}</strong>{issue.message}</p>)}</div>
      <CadConstraintPanel parts={derived.parts} constraints={engineeringProject.constraints || []} onChange={constraints=>setEngineeringProject(old=>updateEngineeringConstraints(old,constraints))}/>
      <p className={styles.disclaimer}>ویرایش و افزودن پاکت‌های هندسی و کنترل تداخل اولیه فعال است. این قیود هنوز جایگزین محاسبات نصب، لقی‌های استاندارد، تحلیل سازه‌ای، مشخصات سازنده یا تأیید مهندس نیستند. کتابخانه قطعات صنعتی و جزئیات ساخت باید با داده‌های معتبر سازندگان تکمیل شوند.</p>
    </section>
  </main>;
}
