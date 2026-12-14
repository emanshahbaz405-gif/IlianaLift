import { deriveEngineeringProject, type EngineeringFeatureRecord, type EngineeringProjectModel, type EngineeringPart } from "./engineeringProjectModel";

export type FeatureGraphResult = {
  ordered: EngineeringFeatureRecord[];
  cycles: string[][];
  missingInputs: Array<{featureId:string;partId:string}>;
  missingDependencies: Array<{featureId:string;dependencyId:string}>;
  duplicateOutputs: Array<{partId:string;featureIds:string[]}>;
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
  for(const feature of features){
    const deps=new Set<string>();
    for(const dependencyId of feature.dependencies||[]){
      if(byId.has(dependencyId))deps.add(dependencyId);
      else missingDependencies.push({featureId:feature.id,dependencyId});
    }
    for(const partId of feature.inputPartIds||[]){
      const upstream=byOutput.get(partId);
      if(upstream)deps.add(upstream);
      else if(producers.has(partId)) {
        // A duplicated producer cannot be selected deterministically.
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
  return {ordered,cycles,missingInputs,missingDependencies,duplicateOutputs,downstream,dependencies:dependencyMap};
}

export async function recomputeEngineeringFeatureGraph(
  project:EngineeringProjectModel,
  execute:(feature:EngineeringFeatureRecord,inputs:EngineeringPart[])=>Promise<EngineeringPart[]>
):Promise<{parts:EngineeringPart[];completed:string[];failed:Array<{featureId:string;message:string}>;rolledBack:boolean;blocked:string[]}> {
  const graph=buildEngineeringFeatureGraph(project);
  if(graph.cycles.length)throw new Error("Feature graph contains dependency cycles; recompute stopped before changing project data.");
  if(graph.missingInputs.length)throw new Error("Feature graph contains missing input parts; recompute stopped before changing project data.");
  if(graph.missingDependencies.length)throw new Error("Feature graph contains missing dependency references; recompute stopped before changing project data.");
  if(graph.duplicateOutputs.length)throw new Error("Feature graph contains duplicate output producers; recompute stopped before changing project data.");
  const originalParts=deriveEngineeringProject(project).parts.map(part=>({...part}));
  const featureOutputIds=new Set(graph.ordered.map(feature=>feature.outputPartId).filter((id):id is string=>Boolean(id)));
  let workingParts=originalParts.filter(part=>!featureOutputIds.has(part.id)).map(part=>({...part}));
  const completed:string[]=[],blocked:string[]=[];
  const failed:Array<{featureId:string;message:string}>=[];
  const completedSet=new Set<string>();
  const blockedSet=new Set<string>();
  for(const feature of graph.ordered){
    if(feature.status==="suppressed"){blocked.push(feature.id);blockedSet.add(feature.id);continue;}
    const featureDependencies=graph.dependencies[feature.id]||[];
    const blockedDependency=featureDependencies.find(id=>blockedSet.has(id));
    if(blockedDependency){blocked.push(feature.id);blockedSet.add(feature.id);continue;}
    const unavailableDependency=featureDependencies.find(id=>!completedSet.has(id));
    if(unavailableDependency){failed.push({featureId:feature.id,message:"یکی از Featureهای وابسته بازسازی نشده است: "+unavailableDependency});break;}
    const inputs=(feature.inputPartIds||[]).map(id=>workingParts.find(part=>part.id===id)).filter((part):part is EngineeringPart=>Boolean(part));
    if(inputs.length!==(feature.inputPartIds||[]).length){failed.push({featureId:feature.id,message:"ورودی لازم برای بازسازی Feature در مدل فعلی وجود ندارد."});break;}
    try{
      const output=await execute(feature,inputs);
      if(!Array.isArray(output)||output.some(part=>!part?.id)){throw new Error("Feature executor خروجی قطعات معتبر برنگرداند.");}
      const outputIds=new Set(output.map(part=>part.id));
      if(feature.outputPartId&&!outputIds.has(feature.outputPartId)){throw new Error("شناسه خروجی Feature با outputPartId ثبت‌شده مطابقت ندارد.");}
      workingParts=[...workingParts.filter(part=>!outputIds.has(part.id)&&!(feature.outputPartId&&part.id===feature.outputPartId)),...output];
      completed.push(feature.id);completedSet.add(feature.id);
    }catch(error){
      failed.push({featureId:feature.id,message:error instanceof Error?error.message:String(error)});
      break;
    }
  }
  if(failed.length)return {parts:originalParts,completed:[],failed,rolledBack:true,blocked};
  return {parts:workingParts,completed,failed,rolledBack:false,blocked};
}
