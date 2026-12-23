import { deriveEngineeringProject, type EngineeringFeatureRecord, type EngineeringProjectModel, type EngineeringPart } from "./engineeringProjectModel";

export type FeatureExecutionResult = {
  parts: EngineeringPart[];
  disposition: "rebuilt" | "preserved";
  message?: string;
};
export type FeatureExecutor = (
  feature: EngineeringFeatureRecord,
  inputs: EngineeringPart[]
) => Promise<EngineeringPart[] | FeatureExecutionResult>;

export type FeatureGraphResult = {
  ordered: EngineeringFeatureRecord[];
  cycles: string[][];
  missingInputs: Array<{featureId:string;partId:string}>;
  missingDependencies: Array<{featureId:string;dependencyId:string}>;
  duplicateOutputs: Array<{partId:string;featureIds:string[]}>;
  missingSketches: Array<{featureId:string;sketchId:string}>;
  staleSketches: Array<{featureId:string;sketchId:string;recordedRevision:number;currentRevision:number}>;
  sketchDependencies: Record<string,string[]>;
  downstream: Record<string,string[]>;
  dependencies: Record<string,string[]>;
};

export function buildEngineeringFeatureGraph(project:EngineeringProjectModel,knownParts?:EngineeringPart[]):FeatureGraphResult {
  const features=(project.featureHistory||[]).filter(feature=>feature.status!=="removed");
  const byId=new Map(features.map(feature=>[feature.id,feature]));
  const producers=new Map<string,string[]>();
  for(const feature of features)if(feature.outputPartId){
    const ids=producers.get(feature.outputPartId)||[];
    ids.push(feature.id);producers.set(feature.outputPartId,ids);
  }
  const byOutput=new Map<string,string>();
  const duplicateOutputs=Array.from(producers.entries()).filter(([,ids])=>ids.length>1).map(([partId,featureIds])=>({partId,featureIds}));
  for(const [partId,ids] of producers)if(ids.length===1)byOutput.set(partId,ids[0]);
  const existingParts=new Set((knownParts||deriveEngineeringProject(project).parts).map(part=>part.id));
  const dependencies=new Map<string,Set<string>>(),downstream:Record<string,string[]>={};
  const missingInputs:Array<{featureId:string;partId:string}>=[];
  const missingDependencies:Array<{featureId:string;dependencyId:string}>=[];
  const missingSketches:Array<{featureId:string;sketchId:string}>=[];
  const staleSketches:Array<{featureId:string;sketchId:string;recordedRevision:number;currentRevision:number}>=[];
  const sketchDependencies:Record<string,string[]>={};
  const sketches=new Map((project.sketches||[]).map(sketch=>[sketch.id,sketch]));
  for(const feature of features){
    const deps=new Set<string>();
    const stored=feature.parameters||{};
    const operationParameters=(stored.operationParameters&&typeof stored.operationParameters==="object"?stored.operationParameters:{}) as Record<string,unknown>;
    const sectionIds=Array.isArray(operationParameters.sectionSketchIds)?operationParameters.sectionSketchIds.map(String):[];
    const sourceSketchIds=[...new Set([...(feature.sourceSketchIds||[]),String(stored.sourceSketchId||operationParameters.sourceSketchId||"").trim(),...sectionIds,String(operationParameters.pathSketchId||"").trim()].filter(Boolean))];
    sketchDependencies[feature.id]=sourceSketchIds;
    for(const sketchId of sourceSketchIds){
      const sketch=sketches.get(sketchId);
      if(!sketch){missingSketches.push({featureId:feature.id,sketchId});continue;}
      const currentRevision=Number(sketch.revision)||1;
      const recordedRevision=Number(feature.sourceSketchRevisions?.[sketchId])||0;
      if(recordedRevision!==currentRevision)staleSketches.push({featureId:feature.id,sketchId,recordedRevision,currentRevision});
    }
    for(const dependencyId of feature.dependencies||[]){
      if(byId.has(dependencyId))deps.add(dependencyId);
      else missingDependencies.push({featureId:feature.id,dependencyId});
    }
    for(const partId of feature.inputPartIds||[]){
      const upstream=byOutput.get(partId);
      if(upstream)deps.add(upstream);
      else if(producers.has(partId)) {
        // Duplicate producers are reported separately and block recompute preflight.
      } else if(!existingParts.has(partId)) missingInputs.push({featureId:feature.id,partId});
    }
    dependencies.set(feature.id,deps);downstream[feature.id]=[];
  }
  for(const [id,deps] of dependencies)for(const dep of deps)downstream[dep]?.push(id);
  const indegree=new Map<string,number>();
  for(const feature of features)indegree.set(feature.id,dependencies.get(feature.id)?.size||0);
  const orderKey=(id:string)=>{const feature=byId.get(id)!;return (feature.createdAt||"")+"|"+id;};
  const queue=features.filter(feature=>indegree.get(feature.id)===0).map(feature=>feature.id).sort((a,b)=>orderKey(a).localeCompare(orderKey(b)));
  const ordered:EngineeringFeatureRecord[]=[];
  for(let cursor=0;cursor<queue.length;cursor++){
    const id=queue[cursor],feature=byId.get(id);if(feature)ordered.push(feature);
    for(const next of downstream[id]||[]){
      const degree=(indegree.get(next)||0)-1;indegree.set(next,degree);
      if(degree===0){queue.push(next);const pending=queue.slice(cursor+1).sort((a,b)=>orderKey(a).localeCompare(orderKey(b)));queue.splice(cursor+1,queue.length-cursor-1,...pending);}
    }
  }
  const remaining=new Set(features.filter(feature=>!ordered.some(item=>item.id===feature.id)).map(feature=>feature.id));
  const cycles:string[][]=[],state=new Map<string,0|1|2>(),stack:string[]=[],emitted=new Set<string>();
  const visit=(id:string)=>{
    state.set(id,1);stack.push(id);
    for(const dep of dependencies.get(id)||[]){
      if(!remaining.has(dep))continue;
      if(state.get(dep)===1){const cycle=stack.slice(stack.lastIndexOf(dep)),key=[...cycle].sort().join("|");if(!emitted.has(key)){cycles.push(cycle);emitted.add(key);}}
      else if(!state.has(dep))visit(dep);
    }
    stack.pop();state.set(id,2);
  };
  for(const id of remaining)if(!state.has(id))visit(id);
  if(remaining.size&&!cycles.length)cycles.push([...remaining]);
  const dependencyMap:Record<string,string[]>={};
  for(const [id,deps] of dependencies)dependencyMap[id]=Array.from(deps);
  return {ordered,cycles,missingInputs,missingDependencies,duplicateOutputs,missingSketches,staleSketches,sketchDependencies,downstream,dependencies:dependencyMap};
}

export async function recomputeEngineeringFeatureGraph(
  project:EngineeringProjectModel,
  execute:FeatureExecutor,
  isProjectCurrent?:()=>boolean
):Promise<{parts:EngineeringPart[];completed:string[];preserved:string[];failed:Array<{featureId:string;message:string}>;rolledBack:boolean;blocked:string[];stale:boolean}> {
  const graph=buildEngineeringFeatureGraph(project);
  if(graph.cycles.length)throw new Error("Feature graph contains dependency cycles; recompute stopped before changing project data.");
  if(graph.missingInputs.length)throw new Error("Feature graph contains missing input parts; recompute stopped before changing project data.");
  if(graph.missingDependencies.length)throw new Error("Feature graph contains missing dependency references; recompute stopped before changing project data.");
  if(graph.missingSketches.length)throw new Error("Feature graph contains missing source sketches; recompute stopped before changing project data: "+graph.missingSketches.map(item=>item.sketchId).join(", ")+".");
  if(graph.duplicateOutputs.length)throw new Error("Feature graph contains duplicate output producers; recompute stopped before changing project data.");
  const originalParts=deriveEngineeringProject(project).parts.map(part=>({...part}));
  const featureOutputIds=new Set(graph.ordered.map(feature=>feature.outputPartId).filter((id):id is string=>Boolean(id)));
  let workingParts=originalParts.filter(part=>!featureOutputIds.has(part.id)).map(part=>({...part}));
  const completed:string[]=[],preserved:string[]=[],blocked:string[]=[];
  const failed:Array<{featureId:string;message:string}>=[];
  const processedSet=new Set<string>();
  const blockedSet=new Set<string>();
  let stale=false;
  for(const feature of graph.ordered){
    if(isProjectCurrent&&!isProjectCurrent()){
      stale=true;failed.push({featureId:feature.id,message:"نسخه پروژه هنگام بازسازی تغییر کرد؛ نتیجه منسوخ کنار گذاشته شد."});break;
    }
    if(feature.status==="suppressed"){blocked.push(feature.id);blockedSet.add(feature.id);continue;}
    const featureDependencies=graph.dependencies[feature.id]||[];
    const blockedDependency=featureDependencies.find(id=>blockedSet.has(id));
    if(blockedDependency){blocked.push(feature.id);blockedSet.add(feature.id);continue;}
    const unavailableDependency=featureDependencies.find(id=>!processedSet.has(id));
    if(unavailableDependency){failed.push({featureId:feature.id,message:"یکی از Featureهای وابسته بازسازی یا حفظ نشده است: "+unavailableDependency});break;}
    const inputs=(feature.inputPartIds||[]).map(id=>workingParts.find(part=>part.id===id)).filter((part):part is EngineeringPart=>Boolean(part));
    if(inputs.length!==(feature.inputPartIds||[]).length){failed.push({featureId:feature.id,message:"ورودی لازم برای بازسازی Feature در مدل فعلی وجود ندارد."});break;}
    try{
      const execution=await execute(feature,inputs);
      if(isProjectCurrent&&!isProjectCurrent()){
        stale=true;failed.push({featureId:feature.id,message:"نسخه پروژه هنگام اجرای OCCT تغییر کرد؛ خروجی این اجرا اعمال نشد."});break;
      }
      const result:FeatureExecutionResult=Array.isArray(execution)
        ? {parts:execution,disposition:"rebuilt"}
        : execution;
      if(!result||!Array.isArray(result.parts)||result.parts.some(part=>!part?.id)){throw new Error("Feature executor خروجی قطعات معتبر برنگرداند.");}
      if(result.disposition==="rebuilt"&&result.parts.some(part=>part.geometryStatus==="stale"))throw new Error("Feature به‌عنوان بازسازی‌شده گزارش شد، اما خروجی آن همچنان منسوخ است.");
      const outputIds=new Set(result.parts.map(part=>part.id));
      if(feature.outputPartId&&!outputIds.has(feature.outputPartId)){throw new Error("شناسه خروجی Feature با outputPartId ثبت‌شده مطابقت ندارد.");}
      workingParts=[...workingParts.filter(part=>!outputIds.has(part.id)&&!(feature.outputPartId&&part.id===feature.outputPartId)),...result.parts];
      if(result.disposition==="preserved"){
        preserved.push(feature.id);
        if(result.parts.some(part=>part.geometryStatus==="stale")){blocked.push(feature.id);blockedSet.add(feature.id);continue;}
      }else completed.push(feature.id);
      processedSet.add(feature.id);
    }catch(error){
      failed.push({featureId:feature.id,message:error instanceof Error?error.message:String(error)});
      break;
    }
  }
  if(failed.length)return {parts:originalParts,completed:[],preserved:[],failed,rolledBack:true,blocked,stale};
  return {parts:workingParts,completed,preserved,failed,rolledBack:false,blocked,stale:false};
}
