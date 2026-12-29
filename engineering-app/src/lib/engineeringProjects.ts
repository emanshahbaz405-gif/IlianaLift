import { apiUrl } from '@/lib/api';
import type { EngineeringProjectModel } from '@/engineering/engineeringProjectModel';

export interface EngineeringProjectSummary {
  id:string; name:string; equipmentType:'elevator'|'escalator'; schemaVersion:number;
  revision:number; createdAt:string; updatedAt:string; snapshotId?:string; accessLevel?:'owner'|'view'|'edit';
}
export interface EngineeringProjectSnapshot extends EngineeringProjectSummary {
  snapshot:{id:string;revision:number;parentRevision:number|null;createdAt:string;document:EngineeringProjectModel};
}
interface EngineeringProjectSnapshotWire extends EngineeringProjectSummary {
  snapshot:{id:string;revision:number;parentRevision:number|null;createdAt:string;document:{schemaVersion:number;equipmentType:'elevator'|'escalator';project:unknown}};
}
export class EngineeringProjectConflictError extends Error {
  constructor(public readonly currentRevision:number){super('This project was changed by another device. Reload it before saving.');this.name='EngineeringProjectConflictError';}
}
async function request<T>(path:string,init?:RequestInit):Promise<T>{
  const response=await fetch(apiUrl(path),{...init,credentials:'include',headers:{'content-type':'application/json',...(init?.headers||{})}});
  if(response.status===401)throw new Error('Authentication required');
  if(response.status===404)throw new Error('Engineering project not found');
  if(response.status===409){const body=await response.json().catch(()=>({}));throw new EngineeringProjectConflictError(Number(body.currentRevision||0));}
  if(response.status===413)throw new Error('Engineering project exceeds the 5 MiB D1 document limit');
  if(!response.ok)throw new Error('Engineering project request failed');
  return response.json() as Promise<T>;
}
const typedArrays:Record<string,(values:number[])=>unknown> = {
  Int8Array:values=>Int8Array.from(values),Uint8Array:values=>Uint8Array.from(values),
  Uint8ClampedArray:values=>Uint8ClampedArray.from(values),Int16Array:values=>Int16Array.from(values),
  Uint16Array:values=>Uint16Array.from(values),Int32Array:values=>Int32Array.from(values),
  Uint32Array:values=>Uint32Array.from(values),Float32Array:values=>Float32Array.from(values),
  Float64Array:values=>Float64Array.from(values)
};
export function serializeEngineeringModel(model:EngineeringProjectModel):string{
  const serialized=JSON.stringify(model,(_key,value)=>{
    if(ArrayBuffer.isView(value)&&!(value instanceof DataView))return {$ilianaTypedArray:value.constructor.name,data:Array.from(value as unknown as ArrayLike<number>)};
    if(value instanceof ArrayBuffer)return {$ilianaArrayBuffer:Array.from(new Uint8Array(value))};
    return value;
  });
  if(typeof serialized!=='string')throw new Error('Engineering model is not serializable');
  return serialized;
}
export function deserializeEngineeringModel(raw:unknown):EngineeringProjectModel{
  const value=JSON.parse(JSON.stringify(raw),(_key,item)=>{
    if(item&&typeof item==='object'&&typeof item.$ilianaTypedArray==='string'&&Array.isArray(item.data)){
      const factory=typedArrays[item.$ilianaTypedArray];if(!factory)throw new Error('Unsupported typed array in engineering snapshot');
      return factory(item.data);
    }
    if(item&&typeof item==='object'&&Array.isArray(item.$ilianaArrayBuffer))return new Uint8Array(item.$ilianaArrayBuffer).buffer;
    return item;
  });
  return value as EngineeringProjectModel;
}
export async function listEngineeringProjects():Promise<EngineeringProjectSummary[]>{
  const data=await request<{projects:EngineeringProjectSummary[]}>('/api/engineering-projects');return data.projects;
}
export async function loadEngineeringProject(id:string):Promise<EngineeringProjectSnapshot>{
  const data=await request<EngineeringProjectSnapshotWire>(`/api/engineering-projects/${encodeURIComponent(id)}`);
  if(!data.snapshot?.document||data.snapshot.revision!==data.revision)throw new Error('Engineering snapshot metadata mismatch');
  return {...data,snapshot:{...data.snapshot,document:deserializeEngineeringModel(data.snapshot.document.project)}};
}
export interface EngineeringProjectVersion {
  id:string; revision:number; parentRevision:number|null; sha256:string;
  byteLength:number; chunkCount:number; createdAt:string;
}
export async function listEngineeringProjectVersions(id:string):Promise<EngineeringProjectVersion[]>{
  const data=await request<{versions:EngineeringProjectVersion[]}>(`/api/engineering-projects/${encodeURIComponent(id)}/versions`);
  return data.versions;
}
export async function loadEngineeringProjectVersion(id:string,revision:number):Promise<EngineeringProjectModel>{
  const data=await request<{projectId:string;snapshot:{revision:number;document:{project:unknown}}}>(`/api/engineering-projects/${encodeURIComponent(id)}/versions/${revision}`);
  if(data.snapshot.revision!==revision)throw new Error('Engineering version metadata mismatch');
  return deserializeEngineeringModel(data.snapshot.document.project);
}
export async function createEngineeringProject(name:string,model:EngineeringProjectModel):Promise<EngineeringProjectSummary>{
  return request<EngineeringProjectSummary>('/api/engineering-projects',{method:'POST',body:JSON.stringify({name,document:{schemaVersion:1,equipmentType:model.equipmentType,project:JSON.parse(serializeEngineeringModel(model))}})});
}
export async function saveEngineeringProject(id:string,name:string,model:EngineeringProjectModel,expectedRevision:number):Promise<EngineeringProjectSummary>{
  return request<EngineeringProjectSummary>(`/api/engineering-projects/${encodeURIComponent(id)}`,{method:'PUT',body:JSON.stringify({name,document:{schemaVersion:1,equipmentType:model.equipmentType,project:JSON.parse(serializeEngineeringModel(model))},expectedRevision})});
}

/** Find a previously migrated legacy project so reopening it never creates a duplicate. */
export async function findEngineeringProjectForLegacySource(sourceProjectId:string):Promise<EngineeringProjectSnapshot|null>{
  const projects=await listEngineeringProjects();
  for(const project of projects){
    const snapshot=await loadEngineeringProject(project.id);
    if(snapshot.snapshot.document.legacySourceProjectId===sourceProjectId)return snapshot;
  }
  return null;
}
