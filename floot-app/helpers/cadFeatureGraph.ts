import { deriveEngineeringProject, type EngineeringFeatureRecord, type EngineeringProjectModel, type EngineeringPart } from "./engineeringProjectModel";

export type FeatureGraphResult = { ordered: EngineeringFeatureRecord[]; cycles: string[][]; missingInputs: Array<{featureId:string;partId:string}>; downstream: Record<string,string[]> };

export function buildEngineeringFeatureGraph(project:EngineeringProjectModel,knownParts?:EngineeringPart[]):FeatureGraphResult {
  const features=(project.featureHistory||[]).filter(f=>f.status!=="removed");
  const byOutput=new Map<string,string>(),byId=new Map(features.map(feature=>[feature.id,feature]));
  for(const feature of features)if(feature.outputPartId)byOutput.set(feature.outputPartId,feature.id);
  const existingParts=new Set((knownParts||deriveEngineeringProject(project).parts).map(part=>part.id));
  const dependencies=new Map<string,Set<string>>(),downstream:Record<string,string[]>={};
  const missingInputs:Array<{featureId:string;partId:string}>=[];
  for(const feature of features){
    const deps=new Set((feature.dependencies||[]).filter(id=>byId.has(id)&&id!==feature.id));
    for(const partId of feature.inputPartIds||[]){
      const upstream=byOutput.get(partId);
      if(upstream&&upstream!==feature.id)deps.add(upstream);
      else if(!existingParts.has(partId)&&!upstream)missingInputs.push({featureId:feature.id,partId});
    }
    dependencies.set(feature.id,deps);downstream[feature.id]=[];
  }
  for(const [id,deps] of dependencies)for(const dep of deps)downstream[dep]?.push(id);
  const indegree=new Map<string,number>();
  for(const feature of features)indegree.set(feature.id,dependencies.get(feature.id)?.size||0);
  const queue=features.filter(feature=>indegree.get(feature.id)===0).map(feature=>feature.id),ordered:EngineeringFeatureRecord[]=[];
  for(let cursor=0;cursor<queue.length;cursor++){
    const id=queue[cursor],feature=byId.get(id);if(feature)ordered.push(feature);
    for(const next of downstream[id]||[]){const degree=(indegree.get(next)||0)-1;indegree.set(next,degree);if(degree===0)queue.push(next);}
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
  return {ordered,cycles,missingInputs,downstream};
}

export async function recomputeEngineeringFeatureGraph(
  project:EngineeringProjectModel,
  execute:(feature:EngineeringFeatureRecord,inputs:EngineeringPart[])=>Promise<EngineeringPart[]>
):Promise<{parts:EngineeringPart[];completed:string[];failed:Array<{featureId:string;message:string}>}> {
  const graph=buildEngineeringFeatureGraph(project);
  if(graph.cycles.length)throw new Error("Feature graph contains dependency cycles; recompute stopped.");
  if(graph.missingInputs.length)throw new Error("Feature graph contains missing input parts; recompute stopped.");
  let parts=[...project.additionalParts],completed:string[]=[];
  const failed:Array<{featureId:string;message:string}>=[];
  for(const feature of graph.ordered){
    if(feature.status==="suppressed")continue;
    const inputs=(feature.inputPartIds||[]).map(id=>parts.find(part=>part.id===id)).filter((part):part is EngineeringPart=>Boolean(part));
    try{const output=await execute(feature,inputs);const ids=new Set(feature.outputPartId?[feature.outputPartId]:[]);parts=[...parts.filter(part=>!ids.has(part.id)),...output];completed.push(feature.id);}
    catch(error){failed.push({featureId:feature.id,message:error instanceof Error?error.message:String(error)});break;}
  }
  return {parts,completed,failed};
}
