import type { EngineeringFeatureRecord, EngineeringProjectModel, EngineeringPart } from "./engineeringProjectModel";

export type FeatureGraphResult = { ordered: EngineeringFeatureRecord[]; cycles: string[][]; missingInputs: Array<{featureId:string;partId:string}>; downstream: Record<string,string[]> };

export function buildEngineeringFeatureGraph(project:EngineeringProjectModel):FeatureGraphResult {
  const features=(project.featureHistory||[]).filter(f=>f.status!=="removed");
  const byOutput=new Map<string,string>();
  for(const feature of features)if(feature.outputPartId)byOutput.set(feature.outputPartId,feature.id);
  const dependencies=new Map<string,Set<string>>();
  const downstream:Record<string,string[]>={};
  const missingInputs:Array<{featureId:string;partId:string}>=[];
  for(const feature of features){
    const deps=new Set(feature.dependencies||[]);
    for(const partId of feature.inputPartIds||[]){
      const upstream=byOutput.get(partId);
      if(upstream)deps.add(upstream);
      else if(project.additionalParts.some(p=>p.id===partId)===false && !partId)missingInputs.push({featureId:feature.id,partId});
    }
    deps.delete(feature.id);
    dependencies.set(feature.id,deps);
    downstream[feature.id]=[];
  }
  for(const [id,deps] of dependencies)for(const dep of deps)if(downstream[dep])downstream[dep].push(id);
  const indegree=new Map<string,number>();
  for(const feature of features)indegree.set(feature.id,dependencies.get(feature.id)?.size||0);
  const queue=features.filter(f=>indegree.get(f.id)===0).map(f=>f.id),ordered:EngineeringFeatureRecord[]=[];
  while(queue.length){
    const id=queue.shift()!,feature=features.find(f=>f.id===id);if(feature)ordered.push(feature);
    for(const next of downstream[id]||[]){const value=(indegree.get(next)||0)-1;indegree.set(next,value);if(value===0)queue.push(next);}
  }
  const remaining=features.filter(f=>!ordered.some(item=>item.id===f.id));
  const cycles=remaining.length?remaining.map(f=>[f.id,...[...(dependencies.get(f.id)||[])]]):[];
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
    const inputs=(feature.inputPartIds||[]).map(id=>parts.find(p=>p.id===id)).filter((p):p is EngineeringPart=>Boolean(p));
    try{const output=await execute(feature,inputs);const ids=new Set(feature.outputPartId?[feature.outputPartId]:[]);parts=[...parts.filter(p=>!ids.has(p.id)),...output];completed.push(feature.id);}
    catch(error){failed.push({featureId:feature.id,message:error instanceof Error?error.message:String(error)});break;}
  }
  return {parts,completed,failed};
}
