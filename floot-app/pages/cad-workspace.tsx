import React, { useMemo, useState } from "react";
import styles from "./cad-workspace.module.css";
import editorStyles from "./cad-editor.module.css";
import type { LiftDesignInput } from "../helpers/liftDesignEngine";
import { buildLiftCadModel, editCadPart, exportCadDxf, createLibraryPart, LIFT_PART_LIBRARY, renderCadElevation, renderCadIsometric, renderCadPlan, validateCadAssembly, type CadPart, type CadPartKind, type LiftCadModel } from "../helpers/liftCadCore";

type Drawing = "plan" | "elevation" | "iso";
const defaults: LiftDesignInput = { system:"passenger", drive:"traction", floors:6, travelMm:18000, ratedPersons:8, carWidthMm:1100, carDepthMm:1400, shaftWidthMm:1800, shaftDepthMm:1900, doorWidthMm:800, pitMm:1400, overheadMm:4200, speedMs:1, carMassKg:900, balanceFactor:.45, efficiency:.8 };

export default function CadWorkspacePage() {
  const [input,setInput] = useState(defaults);
  const [revision,setRevision] = useState(1);
  const [drawing,setDrawing] = useState<Drawing>("plan");
  const [project,setProject] = useState("پروژه جدید آسانسور");
  const [selected,setSelected] = useState("car-main");
  const [partOverrides,setPartOverrides] = useState<Record<string,Partial<CadPart>>>({});
  const [extraParts,setExtraParts] = useState<CadPart[]>([]);
  const baseModel = useMemo(()=>buildLiftCadModel(input,revision),[input,revision]);
  const model: LiftCadModel = useMemo(()=>({...baseModel,parts:[...baseModel.parts.map(p=>({...p,...partOverrides[p.id]})),...extraParts]}),[baseModel,partOverrides,extraParts]);
  const svg = useMemo(()=>drawing==="plan"?renderCadPlan(model):drawing==="elevation"?renderCadElevation(model):renderCadIsometric(model),[model,drawing]);
  const issues = useMemo(()=>validateCadAssembly(model),[model]);
  const update = (key:keyof LiftDesignInput,value:number|string) => { setInput(old=>({...old,[key]:value})); setRevision(v=>v+1); };
  const field = (label:string,key:keyof LiftDesignInput,unit:string,step=1) => <label className={styles.field} key={key}><span>{label}<small>{unit}</small></span><input type="number" step={step} value={Number(input[key])} onChange={e=>update(key,Number(e.target.value))}/></label>;
  const download = (name:string,content:string,type:string) => { const url=URL.createObjectURL(new Blob([content],{type})); const a=document.createElement("a"); a.href=url; a.download=name; a.click(); URL.revokeObjectURL(url); };
  const partCounts = (kind:string) => model.parts.filter(p=>p.kind===kind).length;
  const selectedPart = model.parts.find(p=>p.id===selected);
  const editSelected = (key:keyof CadPart,value:string|number) => { if(!selectedPart || !selectedPart.editable) return; if(extraParts.some(p=>p.id===selected)) setExtraParts(old=>old.map(p=>p.id===selected?{...p,[key]:value}:p)); else setPartOverrides(old=>({...old,[selected]:{...old[selected],[key]:value}})); setRevision(v=>v+1); };
  const addPart = (kind:CadPartKind) => { const part=createLibraryPart(kind,model,revision+extraParts.length+1); setExtraParts(old=>[...old,part]); setSelected(part.id); setRevision(v=>v+1); };
  const removeSelected = () => { if(!selectedPart?.editable || !extraParts.some(p=>p.id===selected)) return; setExtraParts(old=>old.filter(p=>p.id!==selected)); setSelected("car-main"); setRevision(v=>v+1); };
  return <main className={styles.app} dir="rtl">
    <header className={styles.header}><a href="/" className={styles.brand}>ILIANA<span>LIFT</span></a><div><b>مرکز طراحی و مهندسی آسانسور</b><small>ELEVATOR DESIGN & ENGINEERING CENTER · REV {revision}</small></div><nav className="flex flex-wrap gap-2"><a className="rounded border px-3 py-2 text-xs" href="/engineering-lab">مرکز طراحی</a><a className="rounded border border-amber-600 bg-amber-50 px-3 py-2 text-xs" href="/escalator-workspace">طراحی پله‌برقی</a></nav></header>
    <section className={styles.title}><div><span>ENGINEERING / CAD WORKSPACE</span><h1>محیط مدل‌سازی و نقشه‌کشی آسانسور</h1><p>مدل مرکزی واحد؛ تمام نماها و قطعات از پارامترهای همین پروژه تولید می‌شوند.</p></div><label>نام پروژه<input value={project} onChange={e=>setProject(e.target.value)}/></label></section>
    <div className={styles.layout}>
      <aside className={styles.panel}><h2>پارامترهای مدل</h2><div className={styles.sectionLabel}>سیستم و حرکت</div>
        <label className={styles.field}><span>کاربری</span><select value={input.system} onChange={e=>update("system",e.target.value)}><option value="passenger">مسافربر</option><option value="freight">باربر</option><option value="hospital">بیمارستانی</option><option value="panoramic">پانوراما</option><option value="home">خانگی</option><option value="car_lift">خودروبر</option><option value="industrial">صنعتی</option></select></label>
        <label className={styles.field}><span>محرکه</span><select value={input.drive} onChange={e=>update("drive",e.target.value)}><option value="traction">کششی</option><option value="hydraulic">هیدرولیک</option></select></label>
        <div className={styles.fields}>{field("تعداد توقف","floors","طبقه")}{field("ارتفاع مسیر","travelMm","mm")}{field("سرعت نامی","speedMs","m/s",.1)}{field("ظرفیت هدف","ratedPersons","نفر")}</div>
        <div className={styles.sectionLabel}>ابعاد اصلی · mm</div><div className={styles.fields}>{field("عرض چاه","shaftWidthMm","mm")}{field("عمق چاه","shaftDepthMm","mm")}{field("عرض کابین","carWidthMm","mm")}{field("عمق کابین","carDepthMm","mm")}{field("عرض درب","doorWidthMm","mm")}{field("چاهک","pitMm","mm")}{field("اورهد","overheadMm","mm")}</div>
        <div className={styles.sectionLabel}>جرم و محرکه</div><div className={styles.fields}>{field("جرم کابین خالی","carMassKg","kg")}{field("ضریب تعادل","balanceFactor","0–1",.01)}{field("بازده فرضی","efficiency","0–1",.01)}</div>
        <button className={styles.reset} onClick={()=>{setInput(defaults);setRevision(v=>v+1)}}>بازنشانی پارامترها</button>
      </aside>
      <section className={styles.panel}><div className={styles.drawingHead}><div><span>MODEL SPACE / {drawing.toUpperCase()}</span><h2>{drawing==="plan"?"پلان افقی":drawing==="elevation"?"مقطع قائم":"نمای ایزومتریک"}</h2></div><div className={styles.tabs}><button className={drawing==="plan"?styles.active:""} onClick={()=>setDrawing("plan")}>پلان 2D</button><button className={drawing==="elevation"?styles.active:""} onClick={()=>setDrawing("elevation")}>مقطع</button><button className={drawing==="iso"?styles.active:""} onClick={()=>setDrawing("iso")}>ایزومتریک</button></div></div>
        <div className={styles.canvas} dangerouslySetInnerHTML={{__html:svg}}/><div className={styles.drawingActions}><button onClick={()=>download(`${project}-plan.dxf`,exportCadDxf(model),"application/dxf")}>خروجی CAD · DXF</button><button onClick={()=>download(`${project}-model.svg`,svg,"image/svg+xml")}>خروجی SVG</button><button onClick={()=>download(`${project}-model.json`,JSON.stringify(model,null,2),"application/json")}>ذخیره مدل پارامتریک JSON</button></div>
        <div className={styles.modelMeta}><span>واحد: mm</span><span>اجزای مدل: {model.parts.length}</span><span>ابعاد چاه: {model.bounds.width} × {model.bounds.depth}</span><span>ارتفاع کل: {model.bounds.height} mm</span></div>
      </section>
    </div>
    <section className={styles.panel}><div className={styles.drawingHead}><div><span>PARAMETRIC ASSEMBLY / COMPONENT LIBRARY</span><h2>درخت قطعات و کتابخانه اولیه</h2></div><b>{model.parts.length} INSTANCES</b></div><div className={styles.partsGrid}>{LIFT_PART_LIBRARY.map(item=><button key={item.kind} className={`${styles.partCard} ${model.parts.some(p=>p.kind===item.kind)?styles.partPresent:""}`} onClick={()=>setSelected(model.parts.find(p=>p.kind===item.kind)?.id||item.kind)}><b>{item.nameFa}</b><span>{item.descriptionFa}</span><small>{partCounts(item.kind)} نمونه · {item.material}</small></button>)}</div>
      <div className={editorStyles.libraryTools}><b>افزودن قطعه از کتابخانه</b><div>{LIFT_PART_LIBRARY.filter(item=>item.kind!=="shaft").map(item=><button key={item.kind} onClick={()=>addPart(item.kind)}>{item.nameFa} +</button>)}</div></div>
      <div className={styles.tree}><b>ساختار اسمبلی فعلی · انتخاب قطعه برای ویرایش</b>{model.parts.map(part=><button key={part.id} className={selected===part.id?styles.partSelected:""} onClick={()=>setSelected(part.id)}><span>{part.id}</span><strong>{part.name}</strong><small>{part.width} × {part.depth} × {part.height} mm</small></button>)}</div>
      {selectedPart && <div className={editorStyles.editor}><div><b>ویرایش مشخصات قطعه</b><small>{selectedPart.id} · {selectedPart.editable?"قابل ویرایش":"مرجع قفل‌شده"}</small></div><div className={editorStyles.editorGrid}><label>نام قطعه<input value={selectedPart.name} disabled={!selectedPart.editable} onChange={e=>editSelected("name",e.target.value)}/></label>{(["x","y","z","width","depth","height"] as const).map(key=><label key={key}>{key.toUpperCase()} · mm<input type="number" value={selectedPart[key]} disabled={!selectedPart.editable} onChange={e=>editSelected(key,Number(e.target.value))}/></label>)}<label>جنس / مشخصات<input value={selectedPart.material} disabled={!selectedPart.editable} onChange={e=>editSelected("material",e.target.value)}/></label></div>{extraParts.some(p=>p.id===selected)&&<button className={editorStyles.removePart} onClick={removeSelected}>حذف قطعه انتخاب‌شده</button>}</div>}
      <div className={editorStyles.constraintPanel}><b>کنترل قیود هندسی اسمبلی</b><span>{issues.length===0?"تعارض هندسی اولیه شناسایی نشد.":`${issues.length} مورد نیازمند بررسی`}</span>{issues.map((issue,i)=><p key={`${issue.partId}-${i}`} data-severity={issue.severity}><strong>{issue.severity==="error"?"خطا":"هشدار"} · {issue.partId||"مدل"}</strong>{issue.message}</p>)}</div>
      <p className={styles.disclaimer}>ویرایش و افزودن پاکت‌های هندسی و کنترل تداخل اولیه فعال است. این قیود هنوز جایگزین محاسبات نصب، لقی‌های استاندارد، تحلیل سازه‌ای، مشخصات سازنده یا تأیید مهندس نیستند. کتابخانه قطعات صنعتی و جزئیات ساخت باید با داده‌های معتبر سازندگان تکمیل شوند.</p>
    </section>
  </main>;
}