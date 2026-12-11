import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { buildDefaultSpecs, isElevatorCategory } from "../helpers/elevatorCatalog";
import LegacyLiftDesignerPanel, { legacySpecsToLiftParameters } from "../components/LegacyLiftDesignerPanel";
import type { CadGeometryDefinition } from "../helpers/cadKernel";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import styles from "./cad-workspace.module.css";
import editorStyles from "./cad-editor.module.css";
import type { LiftDesignInput } from "../helpers/liftDesignEngine";
import { exportCadDxf, createLibraryPart, LIFT_PART_LIBRARY, validateCadAssembly, type CadPart, type CadPartKind, type LiftCadModel } from "../helpers/liftCadCore";
import { createEngineeringProject, deriveEngineeringProject, updateEngineeringParameters, updateEngineeringProjectName, updateEngineeringPart, addEngineeringPart, removeEngineeringPart, DEFAULT_ELEVATOR_PARAMETERS, serializeEngineeringProject, ENGINEERING_COMPONENT_LIBRARY, updateEngineeringFeatureOutputs } from "../helpers/engineeringProjectModel";
import type { LiftDesignResult } from "../helpers/liftDesignEngine";
import { getEngineeringProjects } from "../endpoints/engineering/projects_GET.schema";
import { postSaveEngineeringProject } from "../endpoints/engineering/projects_POST.schema";
import { parseEngineeringProjectModel } from "../helpers/engineeringProjectModel";
import { toast } from "../helpers/toast";
import EngineeringViewport from "../components/EngineeringViewport";
import CadConstraintPanel from "../components/CadConstraintPanel";
import CadAdvancedTools from "../components/CadAdvancedTools";
import CadFeatureTree from "../components/CadFeatureTree";
import { recomputeEngineeringFeatureGraph } from "../helpers/cadFeatureGraph";
import { createOcctFeatureExecutor } from "../helpers/occtFeatureExecutor";
import { OCCT_CAD_WORKER_URL } from "../helpers/occtRuntime";
import CadInterchangePanel from "../components/CadInterchangePanel";
import EngineeringCatalogPanel from "../components/EngineeringCatalogPanel";
import EquipmentGroupConfigurator from "../components/EquipmentGroupConfigurator";
import EngineeringAnalysisPanel from "../components/EngineeringAnalysisPanel";
import EngineeringDesignReviewPanel from "../components/EngineeringDesignReviewPanel";
import EngineeringParameterExpressionPanel from "../components/EngineeringParameterExpressionPanel";
import SheetMetalPanelTool from "../components/SheetMetalPanelTool";
import ShaftWizard from "../components/ShaftWizard";
import { updateEngineeringAnalysisInputs, updateEngineeringReview, updateLegacyDesignProfile } from "../helpers/engineeringProjectModel";
import { useEngineeringProjectHistory } from "../helpers/engineeringHistory";
import { useLanguage, LanguageToggle } from "../helpers/i18n";
import { updateEngineeringConstraints, updateEngineeringAssemblies, updateEngineeringSketches, updateEngineeringParts, updateEngineeringJoints, toggleEngineeringFeature, updateEngineeringFeatureLabel } from "../helpers/engineeringProjectModel";

type Drawing = "plan" | "elevation" | "iso";
export default function CadWorkspacePage() {
  const { tr, direction, formatNumber } = useLanguage();
  const { project: engineeringProject, setProject: setEngineeringProject, undo: undoProject, redo: redoProject, canUndo, canRedo } = useEngineeringProjectHistory(()=>createEngineeringProject("elevator"));
  const input = engineeringProject.parameters as LiftDesignInput;
  const revision = engineeringProject.revision;
  const [drawing,setDrawing] = useState<Drawing>("plan");
  const project = engineeringProject.name;
  const [selected,setSelected] = useState("car-main");
  const [cadExchangeBusy,setCadExchangeBusy] = useState(false);
  const [cadExchangeMessage,setCadExchangeMessage] = useState("");
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedProjectId = searchParams.get("projectId");
  const requestedCategory = searchParams.get("category");
  const projectsQuery = useQuery({ queryKey: ["engineering", "projects"], queryFn: getEngineeringProjects });
  useEffect(() => {
    if (!requestedProjectId || !projectsQuery.data) return;
    const saved = projectsQuery.data.projects.find(item => item.id === requestedProjectId);
    if (!saved) {
      toast.error(tr("پروژه در فهرست حساب پیدا نشد."));
    } else {
      try {
        setEngineeringProject(parseEngineeringProjectModel(saved.specs, "elevator"));
        setSelected("car-main");
        toast.success(tr("پروژه از مدل مرکزی بارگذاری شد."));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : tr("بارگذاری پروژه ناموفق بود."));
      }
    }
    setSearchParams(current => {
      const next = new URLSearchParams(current);
      next.delete("projectId");
      next.delete("category");
      return next;
    }, { replace: true });
  }, [requestedProjectId, projectsQuery.data]);
  useEffect(() => {
    if (requestedProjectId || !requestedCategory) return;
    if (!isElevatorCategory(requestedCategory) || requestedCategory === "escalator") {
      toast.error(tr("دسته انتخاب‌شده برای محیط آسانسور معتبر نیست."));
    } else {
      const specs = buildDefaultSpecs(requestedCategory);
      setEngineeringProject(old => updateLegacyDesignProfile(
        updateEngineeringParameters(old, legacySpecsToLiftParameters(requestedCategory, specs)),
        requestedCategory,
        specs,
      ));
    }
    setSearchParams(current => {
      const next = new URLSearchParams(current);
      next.delete("category");
      return next;
    }, { replace: true });
  }, [requestedProjectId, requestedCategory]);
  const saveMutation = useMutation({ mutationFn: postSaveEngineeringProject, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["engineering", "projects"] }); toast.success(tr("پروژه مهندسی در حساب شما ذخیره شد.")); }, onError: error => toast.error(error instanceof Error ? error.message : tr("ذخیره پروژه انجام نشد.")) });
  const derived = useMemo(()=>deriveEngineeringProject(engineeringProject),[engineeringProject]);
  const recomputeFeatures = async () => {
    const result = await recomputeEngineeringFeatureGraph(engineeringProject, createOcctFeatureExecutor(engineeringProject));
    if (result.rolledBack || result.failed.length) throw new Error(result.failed[0]?.message || tr("بازسازی Featureها انجام نشد و تغییرات اعمال نشدند."));
    setEngineeringProject(old => updateEngineeringFeatureOutputs(old, result.parts));
  };
  const handleToggleFeature = async (featureId:string) => {
    const candidate=toggleEngineeringFeature(engineeringProject,featureId);
    try {
      const result=await recomputeEngineeringFeatureGraph(candidate,createOcctFeatureExecutor(candidate));
      if(result.rolledBack||result.failed.length)throw new Error(result.failed[0]?.message||tr("بازسازی زنجیره Featureها انجام نشد."));
      setEngineeringProject(updateEngineeringFeatureOutputs(candidate,result.parts));
      toast.success(tr("وضعیت Feature و تمام خروجی‌های وابسته بازسازی شد."));
    } catch(error) {
      toast.error(tr("تغییر وضعیت Feature اعمال نشد؛ وابستگی‌ها حفظ شدند: ")+(error instanceof Error?error.message:String(error)));
    }
  };
  const handleSketchesChange = async (items: NonNullable<typeof engineeringProject.sketches>) => {
    const previous = new Map((engineeringProject.sketches || []).map(sketch => [sketch.id, JSON.stringify(sketch)]));
    const changedIds = new Set(items.filter(sketch => previous.get(sketch.id) !== JSON.stringify(sketch)).map(sketch => sketch.id));
    for (const oldSketch of engineeringProject.sketches || []) if (!items.some(sketch => sketch.id === oldSketch.id)) changedIds.add(oldSketch.id);
    const affected = (engineeringProject.featureHistory || []).some(feature => {
      if (feature.status !== "active") return false;
      const parameters = feature.parameters || {};
      const operationParameters = (parameters.operationParameters || {}) as Record<string, unknown>;
      const snapshot = parameters.partSnapshot as { cadGeometry?: { sourceSketchId?: string } } | undefined;
      const sourceId = String(parameters.sourceSketchId || operationParameters.sourceSketchId || snapshot?.cadGeometry?.sourceSketchId || "");
      const sectionIds = Array.isArray(operationParameters.sectionSketchIds) ? operationParameters.sectionSketchIds.map(String) : [];
      return changedIds.has(sourceId) || sectionIds.some(id => changedIds.has(id));
    });
    const nextProject = updateEngineeringSketches(engineeringProject, items);
    if (!affected) { setEngineeringProject(nextProject); return; }
    try {
      const result = await recomputeEngineeringFeatureGraph(nextProject, createOcctFeatureExecutor(nextProject));
      if (result.rolledBack || result.failed.length) throw new Error(result.failed[0]?.message || tr("بازسازی وابستگی‌ها انجام نشد."));
      setEngineeringProject(old => updateEngineeringFeatureOutputs(updateEngineeringSketches(old, items), result.parts));
      toast.success(tr("هندسه و Featureهای وابسته پس از تغییر Sketch بازسازی شدند."));
    } catch (error) {
      toast.error(tr("تغییر Sketch اعمال نشد؛ برای جلوگیری از ناسازگاری، مدل قبلی حفظ شد: ") + (error instanceof Error ? error.message : String(error)));
    }
  };
  const baseModel = derived.elevatorCadModel!;
  const model: LiftCadModel = baseModel;
  const svg = derived.drawings[drawing==="iso"?"isometric":drawing];
  const issues = useMemo(()=>validateCadAssembly(model),[model]);
  const calculation = derived.calculation as LiftDesignResult;
  const update = (key:keyof LiftDesignInput,value:number|string) => { setEngineeringProject(old=>updateEngineeringParameters(old,{[key]:value} as Partial<LiftDesignInput>)); };
  const field = (label:string,key:keyof LiftDesignInput,unit:string,step=1) => <label className={styles.field} key={key}><span>{tr(label)}<small>{unit}</small></span><input type="number" step={step} value={Number(input[key])} onChange={e=>update(key,Number(e.target.value))}/></label>;
  const download = (name:string,content:string,type:string) => { const url=URL.createObjectURL(new Blob([content],{type})); const a=document.createElement("a"); a.href=url; a.download=name; a.click(); URL.revokeObjectURL(url); };
  const runOcctWorker = async (message:Record<string,unknown>) => {
    const workerUrl=OCCT_CAD_WORKER_URL;
    const response=await fetch(workerUrl);
    if(!response.ok)throw new Error(tr("دریافت موتور تبادل OCCT ناموفق بود."));
    const source=await response.text();
    const blobUrl=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
    const worker=new Worker(blobUrl,{type:"module"});
    return await new Promise<any>((resolve,reject)=>{
      const cleanup=()=>{worker.terminate();URL.revokeObjectURL(blobUrl);};
      worker.onmessage=(event:MessageEvent)=>{
        const data=event.data;
        if(data?.type==="occt-solid-error"){cleanup();reject(new Error(data.message||tr("خطای OCCT")));return;}
        if(data?.type==="occt-step-result"||data?.type==="occt-brep-result"||data?.type==="occt-inspect-result"||data?.type==="occt-import-result"){cleanup();resolve(data);}
      };
      worker.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||tr("خطای Worker OCCT")));};
      worker.postMessage(message);
    });
  };
  const exportSelectedStep = async () => {
    if(!selectedPart?.occtMesh)return;
    setCadExchangeBusy(true);setCadExchangeMessage(tr("در حال آماده‌سازی STEP AP242…"));
    try{
      const result=await runOcctWorker({type:"export-step",brep:selectedPart.occtMesh.brep});
      download(`${selectedPart.name.replace(/[^\\p{L}\\p{N}-]+/gu,"-")}.step`,String(result.step),"model/step");
      setCadExchangeMessage(tr("فایل STEP AP242 با واحد میلی‌متر آماده شد · ")+(result.topology?.faces||0)+" سطح · "+(result.topology?.solids||0)+" حجم");
    }catch(error){setCadExchangeMessage(error instanceof Error?error.message:String(error));}
    finally{setCadExchangeBusy(false);}
  };
  const exportSelectedBrep = async () => {
    if(!selectedPart?.occtMesh)return;
    setCadExchangeBusy(true);setCadExchangeMessage(tr("در حال آماده‌سازی فایل BREP…"));
    try{
      const result=await runOcctWorker({type:"export-brep",brep:selectedPart.occtMesh.brep});
      download(selectedPart.name+".brep",String(result.brep),"application/octet-stream");
      setCadExchangeMessage(tr("خروجی BREP آماده شد · ")+(result.topology?.faces||0)+" سطح · حجم "+Number(result.volumeMm3).toLocaleString(direction === "rtl" ? "fa-IR" : "en-US")+" mm³");
    }catch(error){setCadExchangeMessage(error instanceof Error?error.message:String(error));}
    finally{setCadExchangeBusy(false);}
  };
  const inspectSelectedBrep = async () => {
    if(!selectedPart?.occtMesh)return;
    setCadExchangeBusy(true);setCadExchangeMessage(tr("در حال کنترل توپولوژی و اعتبار B-rep…"));
    try{
      const result=await runOcctWorker({type:"inspect-brep",brep:selectedPart.occtMesh.brep});
      const t=result.topology||{};
      setCadExchangeMessage(tr("کنترل OCCT: ")+(result.valid?tr("هندسه معتبر"):tr("هندسه نامعتبر"))+" · "+(t.solids||0)+" حجم · "+(t.shells||0)+" پوسته · "+(t.faces||0)+" سطح · "+(t.edges||0)+" یال · "+(t.vertices||0)+" رأس · حجم "+Number(result.volumeMm3).toLocaleString(direction === "rtl" ? "fa-IR" : "en-US")+" mm³");
    }catch(error){setCadExchangeMessage(error instanceof Error?error.message:String(error));}
    finally{setCadExchangeBusy(false);}
  };
  const importCadFile = async (event:React.ChangeEvent<HTMLInputElement>) => {
    const file=event.target.files?.[0];if(!file)return;
    setCadExchangeBusy(true);setCadExchangeMessage(`${tr("در حال ورود فایل با OCCT…")} ${file.name}`);
    try{
      const text=await file.text();
      const extension=file.name.toLowerCase().split(".").pop();
      const result=await runOcctWorker({type:extension==="brep"?"import-brep":"import-step",text});
      const positions=Array.from(result.positions as Float32Array),normals=Array.from(result.normals as Float32Array),indices=Array.from(result.indices as Uint32Array);
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
      for(let i=0;i<positions.length;i+=3){minX=Math.min(minX,positions[i]);maxX=Math.max(maxX,positions[i]);minY=Math.min(minY,positions[i+1]);maxY=Math.max(maxY,positions[i+1]);minZ=Math.min(minZ,positions[i+2]);maxZ=Math.max(maxZ,positions[i+2]);}
      const id=crypto.randomUUID();
      const part={id,kind:"cad-solid",name:file.name.replace(/\\.(step|stp|brep)$/i,""),x:Number.isFinite(minX)?minX:0,y:Number.isFinite(minY)?minY:0,z:Number.isFinite(minZ)?minZ:0,width:Math.max(1,maxX-minX),depth:Math.max(1,maxY-minY),height:Math.max(1,maxZ-minZ),material:`OCCT imported ${result.sourceFormat}`,editable:true,occtMesh:{positions,normals,indices,brep:String(result.brep),volumeMm3:Number(result.volumeMm3)}};
      setEngineeringProject(old=>addEngineeringPart(old,part));setSelected(id);setDrawing("iso");
      setCadExchangeMessage(`مدل ${result.sourceFormat} وارد شد · ${result.topology?.solids||0} حجم · ${result.topology?.faces||0} سطح · حجم ${Number(result.volumeMm3).toLocaleString(direction === "rtl" ? "fa-IR" : "en-US")} mm³ · اعتبار هندسی: ${result.valid?"تأیید OCCT":"نامعتبر"}`);
    }catch(error){setCadExchangeMessage(error instanceof Error?error.message:String(error));}
    finally{setCadExchangeBusy(false);event.target.value="";}
  };
  const partCounts = (kind:string) => model.parts.filter(p=>p.kind===kind).length;
  const selectedPart = model.parts.find(p=>p.id===selected);
  const editSelected = (key:keyof CadPart,value:string|number) => { if(!selectedPart || !selectedPart.editable) return; setEngineeringProject(old=>updateEngineeringPart(old,selected,{[key]:value})); };
  const addPart = (kind:CadPartKind) => { const part=createLibraryPart(kind,model,revision+engineeringProject.additionalParts.length+1); setEngineeringProject(old=>addEngineeringPart(old,part)); setSelected(part.id); };
  const removeSelected = () => { if(!selectedPart?.editable || !engineeringProject.additionalParts.some(p=>p.id===selected)) return; setEngineeringProject(old=>removeEngineeringPart(old,selected)); setSelected("car-main"); };
  return <main className={styles.app} dir={direction}>
    <header className={styles.header}><a href="/" className={styles.brand}>ILIANA<span>LIFT</span></a><div><b>{tr("مرکز طراحی و مهندسی آسانسور")}</b><small>ELEVATOR DESIGN & ENGINEERING CENTER · REV {revision}</small></div><nav className="flex flex-wrap gap-2"><LanguageToggle className="rounded border px-3 py-2 text-xs" /><a className="rounded border px-3 py-2 text-xs" href="/engineering-lab">{tr("مرکز طراحی")}</a><a className="rounded border px-3 py-2 text-xs" href="/projects">{tr("پروژه‌های من")}</a><a className="rounded border border-amber-600 bg-amber-50 px-3 py-2 text-xs" href="/escalator-workspace">{tr("طراحی پله‌برقی")}</a></nav></header>
    <section className={styles.title}><div><span>ENGINEERING / CAD WORKSPACE</span><h1>{tr("محیط مدل‌سازی و نقشه‌کشی آسانسور")}</h1><p>{tr("مدل داده مرکزی نسخه ۲؛ محاسبات و نماها از یک منبع پارامتریک مشتق می‌شوند.")}</p></div><div className="grid gap-2"><label>{tr("نام پروژه")}<input value={project} onChange={e=>setEngineeringProject(old=>updateEngineeringProjectName(old,e.target.value))}/></label><div className="flex flex-wrap gap-2"><button className="rounded bg-slate-800 px-3 py-2 text-xs text-white" disabled={saveMutation.isPending} onClick={()=>saveMutation.mutate({project:engineeringProject})}>{saveMutation.isPending?tr("در حال ذخیره…")):tr("ذخیره در حساب"))}</button><select className="rounded border px-2 py-2 text-xs" defaultValue="" onChange={event=>{const saved=projectsQuery.data?.projects.find(item=>item.id===event.target.value);if(saved){try{setEngineeringProject(parseEngineeringProjectModel(saved.specs,"elevator"));setSelected("car-main");toast.success(tr("پروژه بارگذاری شد."));}catch(error){toast.error(error instanceof Error?error.message:tr("بارگذاری پروژه ناموفق بود."));}}event.target.value="";}}><option value="">{tr("بارگذاری پروژه ذخیره‌شده")}</option>{(projectsQuery.data?.projects||[]).filter(item=>item.category!=="escalator").map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div></div></section>
    <div className={styles.layout}>
      <aside className={styles.panel}><h2>{tr("پارامترهای مدل")}</h2><div className={styles.sectionLabel}>{tr("سیستم و حرکت")}</div>
        <label className={styles.field}><span>{tr("کاربری")}</span><select value={input.system} onChange={e=>update("system",e.target.value)}><option value="passenger">{tr("مسافربر")}</option><option value="freight">{tr("باربر")}</option><option value="hospital">{tr("بیمارستانی")}</option><option value="panoramic">{tr("پانوراما")}</option><option value="home">{tr("خانگی")}</option><option value="car_lift">{tr("خودروبر")}</option><option value="industrial">{tr("صنعتی")}</option></select></label>
        <label className={styles.field}><span>{tr("محرکه")}</span><select value={input.drive} onChange={e=>update("drive",e.target.value)}><option value="traction">{tr("کششی")}</option><option value="hydraulic">{tr("هیدرولیک")}</option></select></label>
        <div className={styles.fields}>{field(tr("تعداد توقف"),"floors","طبقه")}{field(tr("ارتفاع مسیر"),"travelMm","mm")}{field(tr("سرعت نامی"),"speedMs","m/s",.1)}{field(tr("ظرفیت هدف"),"ratedPersons","نفر")}</div>
        <div className={styles.sectionLabel}>{tr("ابعاد اصلی · mm")}</div><div className={styles.fields}>{field(tr("عرض چاه"),"shaftWidthMm","mm")}{field(tr("عمق چاه"),"shaftDepthMm","mm")}{field(tr("عرض کابین"),"carWidthMm","mm")}{field(tr("عمق کابین"),"carDepthMm","mm")}{field(tr("عرض درب"),"doorWidthMm","mm")}{field(tr("چاهک"),"pitMm","mm")}{field(tr("اورهد"),"overheadMm","mm")}</div>
        <div className={styles.sectionLabel}>{tr("جرم و محرکه")}</div><div className={styles.fields}>{field(tr("جرم کابین خالی"),"carMassKg","kg")}{field(tr("ضریب تعادل"),"balanceFactor","0–1",.01)}{field(tr("بازده فرضی"),"efficiency","0–1",.01)}</div>
        <button className={styles.reset} onClick={()=>setEngineeringProject(old=>updateEngineeringParameters(old,DEFAULT_ELEVATOR_PARAMETERS))}>{tr("بازنشانی پارامترها")}</button>
      </aside>
      <section className={styles.panel}><div className={styles.drawingHead}><div><span>MODEL SPACE / {drawing.toUpperCase()}</span><h2>{drawing==="plan"?tr("پلان افقی"):drawing==="elevation"?tr("مقطع قائم"):tr("نمای ایزومتریک")}</h2></div><div className={styles.tabs}><button className={drawing==="plan"?styles.active:""} onClick={()=>setDrawing("plan")}>{tr("پلان 2D")}</button><button className={drawing==="elevation"?styles.active:""} onClick={()=>setDrawing("elevation")}>{tr("مقطع")}</button><button className={drawing==="iso"?styles.active:""} onClick={()=>setDrawing("iso")}>{tr("ایزومتریک")}</button></div></div>
        {drawing==="iso"?<EngineeringViewport parts={derived.parts} equipmentType="elevator" bounds={derived.bounds} selectedPartId={selected} onSelectPart={setSelected} onTransformPart={(id,patch)=>setEngineeringProject(old=>updateEngineeringPart(old,id,patch))}/>:<div className={styles.canvas} dangerouslySetInnerHTML={{__html:svg}}/>}<div className={styles.drawingActions}><button onClick={()=>download(`${project}-plan.dxf`,exportCadDxf(model),"application/dxf")}>{tr("خروجی CAD · DXF")}</button><button disabled={!selectedPart?.occtMesh||cadExchangeBusy} onClick={exportSelectedStep}>{tr("خروجی STEP AP242")}</button><button disabled={!selectedPart?.occtMesh||cadExchangeBusy} onClick={exportSelectedBrep}>خروجی BREP</button><button disabled={!selectedPart?.occtMesh||cadExchangeBusy} onClick={inspectSelectedBrep}>{tr("کنترل کیفیت B-rep")}</button><label className="cursor-pointer rounded border px-3 py-2 text-xs">{tr("ورود STEP / BREP")}<input className="hidden" type="file" accept=".step,.stp,.brep" disabled={cadExchangeBusy} onChange={importCadFile}/></label>{cadExchangeMessage&&<span role="status" className="text-xs">{cadExchangeMessage}</span>}<button onClick={()=>download(`${project}-${drawing}.svg`,svg,"image/svg+xml")} disabled={drawing==="iso"}>{tr("خروجی SVG")}</button><button onClick={()=>download(`${project}-model.json`,serializeEngineeringProject(engineeringProject),"application/json")}>{tr("ذخیره مدل مرکزی پارامتریک JSON")}</button></div>
        <div className={styles.modelMeta}><span>{tr("واحد: mm")}</span><span>اجزای مدل: {model.parts.length}</span><span>ابعاد چاه: {model.bounds.width} × {model.bounds.depth}</span><span>ارتفاع کل: {model.bounds.height} mm</span></div>
      </section>
    </div>
    <section className={styles.panel}><div className={styles.drawingHead}><div><span>LIVE ENGINEERING CALCULATION / REV {revision}</span><h2>{tr("گزارش محاسبات زنده مدل مرکزی")}</h2></div><b>{calculation.valid?"INPUTS VALID":"REVIEW INPUTS"}</b></div><div className="grid grid-cols-2 gap-3 md:grid-cols-5">{[[tr("بار نامی تخمینی"),`${calculation.ratedLoadKg.toFixed(0)} kg`],[tr("مساحت کابین"),`${calculation.carAreaM2.toFixed(2)} m²`],[tr("زمان حرکت ایده‌آل"),`${calculation.idealTravelSeconds.toFixed(1)} s`],[tr("جرم وزنه تعادل"),`${calculation.counterweightMassEstimateKg.toFixed(0)} kg`],[tr("توان ماندگار تخمینی"),`${calculation.steadyStatePowerEstimateKw.toFixed(2)} kW`]].map(([label,value])=><div key={label} className="rounded border bg-slate-50 p-3"><small className="block text-slate-500">{label}</small><b className="mt-1 block">{value}</b></div>)}</div>{calculation.errors.map((message,index)=><p key={`e${index}`} className="mt-2 rounded bg-red-50 p-2 text-sm text-red-800">{tr("خطا")}: {tr(message)}</p>)}{calculation.warnings.map((message,index)=><p key={`w${index}`} className="mt-2 rounded bg-amber-50 p-2 text-sm text-amber-900">هشدار: {message}</p>)}</section>
    <section className={styles.panel}><div className={styles.drawingHead}><div><span>PARAMETRIC ASSEMBLY / COMPONENT LIBRARY</span><h2>{tr("درخت قطعات و کتابخانه اولیه")}</h2></div><b>{model.parts.length} INSTANCES</b></div><div className={styles.partsGrid}>{ENGINEERING_COMPONENT_LIBRARY.filter(item=>item.equipmentType==="elevator").map(item=><button key={item.kind} className={`${styles.partCard} ${model.parts.some(p=>p.kind===item.kind)?styles.partPresent:""}`} onClick={()=>setSelected(model.parts.find(p=>p.kind===item.kind)?.id||item.kind)}><b>{tr(item.nameFa)}</b><span>{tr(item.descriptionFa)}</span><small>{partCounts(item.kind)} نمونه · {item.material}</small></button>)}</div>
      <div className={editorStyles.libraryTools}><b>{tr("افزودن قطعه از کتابخانه")}</b><div>{LIFT_PART_LIBRARY.filter(item=>item.kind!=="shaft").map(item=><button key={item.kind} onClick={()=>addPart(item.kind)}>{tr(item.nameFa)} +</button>)}</div></div>
      <div className={styles.tree}><b>{tr("ساختار اسمبلی فعلی · انتخاب قطعه برای ویرایش")}</b>{model.parts.map(part=><button key={part.id} className={selected===part.id?styles.partSelected:""} onClick={()=>setSelected(part.id)}><span>{part.id}</span><strong>{tr(part.name)}</strong><small>{part.width} × {part.depth} × {part.height} mm</small></button>)}</div>
      {selectedPart && <div className={editorStyles.editor}><div><b>{tr("ویرایش مشخصات قطعه")}</b><small>{selectedPart.id} · {selectedPart.editable?tr("قابل ویرایش"):tr("مرجع قفل‌شده")}</small></div><div className={editorStyles.editorGrid}><label>{tr("نام قطعه")}<input value={selectedPart.name} disabled={!selectedPart.editable} onChange={e=>editSelected("name",e.target.value)}/></label>{(["x","y","z","width","depth","height"] as const).map(key=><label key={key}>{key.toUpperCase()} · mm<input type="number" value={selectedPart[key]} disabled={!selectedPart.editable} onChange={e=>editSelected(key,Number(e.target.value))}/></label>)}<label>{tr("جنس / مشخصات")}<input value={selectedPart.material} disabled={!selectedPart.editable} onChange={e=>editSelected("material",e.target.value)}/></label></div>{engineeringProject.additionalParts.some(p=>p.id===selected)&&<button className={editorStyles.removePart} onClick={removeSelected}>{tr("حذف قطعه انتخاب‌شده")}</button>}</div>}
      <div className={editorStyles.constraintPanel}><b>{tr("کنترل قیود هندسی اسمبلی")}</b><span>{issues.length===0?tr("تعارض هندسی اولیه شناسایی نشد."):`${issues.length} مورد نیازمند بررسی`}</span>{issues.map((issue,i)=><p key={`${issue.partId}-${i}`} data-severity={issue.severity}><strong>{issue.severity==="error"?tr("خطا"):tr("هشدار")} · {issue.partId||"مدل"}</strong>{issue.message}</p>)}</div>
      <CadConstraintPanel parts={derived.parts} constraints={engineeringProject.constraints || []} onChange={constraints=>setEngineeringProject(old=>updateEngineeringConstraints(old,constraints))}/>
      <CadAdvancedTools parts={derived.parts} assemblies={engineeringProject.assemblies || []} sketches={engineeringProject.sketches || []} joints={engineeringProject.joints || []} onPartsChange={parts=>setEngineeringProject(old=>updateEngineeringParts(old,parts))} onAssembliesChange={items=>setEngineeringProject(old=>updateEngineeringAssemblies(old,items))} onSketchesChange={handleSketchesChange} onJointsChange={items=>setEngineeringProject(old=>updateEngineeringJoints(old,items))} onCreateOcctPart={(solidName,result,sourcePartIds=[],feature)=>{const source=result.positions;let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;for(let i=0;i<source.length;i+=3){minX=Math.min(minX,source[i]);maxX=Math.max(maxX,source[i]);minY=Math.min(minY,source[i+1]);maxY=Math.max(maxY,source[i+1]);minZ=Math.min(minZ,source[i+2]);maxZ=Math.max(maxZ,source[i+2]);}const id=crypto.randomUUID();const part={id,kind:"cad-solid",name:solidName,x:minX,y:minY,z:minZ,width:Math.max(1,maxX-minX),depth:Math.max(1,maxY-minY),height:Math.max(1,maxZ-minZ),material:"OCCT Boolean B-rep",editable:true,featureOperation:feature?.workerType||solidName,sourcePartIds,occtFeature:feature,occtMesh:result};setEngineeringProject(old=>addEngineeringPart(old,part));setSelected(id);setDrawing("iso");}} onCreateOcctSolid={(definition,solidName,result)=>{const source=result.positions;let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;for(let i=0;i<source.length;i+=3){minX=Math.min(minX,source[i]);maxX=Math.max(maxX,source[i]);minY=Math.min(minY,source[i+1]);maxY=Math.max(maxY,source[i+1]);minZ=Math.min(minZ,source[i+2]);maxZ=Math.max(maxZ,source[i+2]);}const width=Math.max(1,maxX-minX),depth=Math.max(1,maxY-minY),height=Math.max(1,maxZ-minZ);const part={id:crypto.randomUUID(),kind:"cad-solid",name:solidName,x:minX,y:minY,z:minZ,width,depth,height,material:"OCCT B-rep solid",editable:true,featureOperation:"build-sketch-solid",occtFeature:{workerType:"build-sketch-solid",sourceSketchId:definition.sourceSketchId,parameters:{operation:definition.kind,depthMm:definition.depthMm,revolveAngleDeg:definition.revolveAngleDeg,sourceSketchId:definition.sourceSketchId}},cadGeometry:definition,occtMesh:result};setEngineeringProject(old=>addEngineeringPart(old,part));setDrawing("iso");}} onCreateSolid={(definition:CadGeometryDefinition,solidName:string)=>{const xs=definition.profile.map(p=>p.x),ys=definition.profile.map(p=>p.y),radial=Math.max(1,...xs.map(x=>Math.abs(x))),width=definition.kind==="revolve"?radial*2:Math.max(1,Math.max(...xs)-Math.min(...xs)),height=definition.kind==="revolve"?Math.max(1,Math.max(...ys)-Math.min(...ys)):definition.plane==="XY"?(definition.depthMm||100):Math.max(1,Math.max(...ys)-Math.min(...ys)),depth=definition.kind==="revolve"?radial*2:definition.plane==="XY"?Math.max(1,Math.max(...ys)-Math.min(...ys)):definition.depthMm||100;const part={id:crypto.randomUUID(),kind:"cad-solid",name:solidName,x:0,y:0,z:0,width,depth,height,material:"CAD-generated profile",editable:true,cadGeometry:definition};setEngineeringProject(old=>addEngineeringPart(old,part));}}/>
      <CadFeatureTree project={engineeringProject} parts={derived.parts} canUndo={canUndo} canRedo={canRedo} onUndo={undoProject} onRedo={redoProject} onRemovePart={id=>setEngineeringProject(old=>removeEngineeringPart(old,id))} onToggleFeature={id=>void handleToggleFeature(id)} onRenameFeature={(id,label)=>setEngineeringProject(old=>updateEngineeringFeatureLabel(old,id,label))} onRecompute={recomputeFeatures}/>
      <CadInterchangePanel project={engineeringProject} parts={derived.parts} sketches={engineeringProject.sketches||[]} drawings={derived.drawings} onImportPart={part=>setEngineeringProject(old=>addEngineeringPart(old,part))} onImportSketches={items=>setEngineeringProject(old=>updateEngineeringSketches(old,[...(old.sketches||[]),...items]))} onImportProject={setEngineeringProject}/>
      <EngineeringCatalogPanel equipmentType={engineeringProject.equipmentType} parts={derived.parts} onAdd={part=>setEngineeringProject(old=>addEngineeringPart(old,part))}/>
      <EquipmentGroupConfigurator equipmentType={engineeringProject.equipmentType} project={engineeringProject} parts={derived.parts} onGenerate={generated=>setEngineeringProject(old=>{let next=old;for(const part of old.additionalParts.filter(item=>item.groupId==="equipment-group"))next=removeEngineeringPart(next,part.id);for(const part of generated)next=addEngineeringPart(next,part);return next;})}/>
      {engineeringProject.equipmentType === "elevator" && <LegacyLiftDesignerPanel profile={engineeringProject.legacyDesign} onChange={(category,specs)=>setEngineeringProject(old=>updateEngineeringParameters(updateLegacyDesignProfile(old,category,specs),legacySpecsToLiftParameters(category,specs)))}/>}
      <ShaftWizard value={input} onApply={patch=>setEngineeringProject(old=>updateEngineeringParameters(old,patch))}/>
      <EngineeringParameterExpressionPanel project={engineeringProject} onChange={setEngineeringProject}/>
      <SheetMetalPanelTool/>
      <EngineeringAnalysisPanel project={engineeringProject} onChange={patch=>setEngineeringProject(old=>updateEngineeringAnalysisInputs(old,patch))}/>
      <EngineeringDesignReviewPanel project={engineeringProject} onUpdate={(id,patch)=>setEngineeringProject(old=>updateEngineeringReview(old,id,patch))}/>
      <p className={styles.disclaimer}>{tr("ویرایش و افزودن پاکت‌های هندسی و کنترل تداخل اولیه فعال است. این قیود هنوز جایگزین محاسبات نصب، لقی‌های استاندارد، تحلیل سازه‌ای، مشخصات سازنده یا تأیید مهندس نیستند. کتابخانه قطعات صنعتی و جزئیات ساخت باید با داده‌های معتبر سازندگان تکمیل شوند.")}</p>
    </section>
  </main>;
}
