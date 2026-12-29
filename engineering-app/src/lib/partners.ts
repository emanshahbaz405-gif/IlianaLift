import { apiUrl } from '@/lib/api';
export type PartnerStatus = 'pending' | 'approved' | 'rejected';
export interface PartnerApplication { user_id:string; email:string; full_name:string; phone:string; company_name:string|null; specialty:string; experience:string|null; status:PartnerStatus; review_note:string|null; created_at:string; }
export interface ProjectAssignment { project_id:string; partner_user_id:string; access_level:'view'|'edit'; full_name:string; email:string; created_at:string; }
async function request<T>(path:string,init?:RequestInit):Promise<T>{const response=await fetch(apiUrl(path),{...init,credentials:'include',headers:{'content-type':'application/json',...(init?.headers||{})}});const data=await response.json().catch(()=>({})) as T&{error?:string};if(!response.ok)throw new Error(data.error||'Request failed');return data;}
export async function registerPartner(input:{fullName:string;email:string;phone:string;password:string;companyName:string;specialty:string;experience:string;turnstileToken:string}){return request<{ok:boolean;status:PartnerStatus}>('/api/partners/register',{method:'POST',body:JSON.stringify(input)});}
export async function listPartnerApplications(){return (await request<{partners:PartnerApplication[]}>('/api/admin/partners')).partners;}
export async function reviewPartner(userId:string,status:'approved'|'rejected',reviewNote=''){return request<{ok:boolean;status:PartnerStatus}>(`/api/admin/partners/${encodeURIComponent(userId)}/status`,{method:'POST',body:JSON.stringify({status,reviewNote})});}
export async function listProjectAssignments(){return (await request<{assignments:ProjectAssignment[]}>('/api/admin/project-assignments')).assignments;}
export async function assignPartner(projectId:string,partnerUserId:string,accessLevel:'view'|'edit'){return request('/api/admin/projects/'+encodeURIComponent(projectId)+'/assignments',{method:'POST',body:JSON.stringify({partnerUserId,accessLevel})});}
export async function removePartnerAssignment(projectId:string,partnerUserId:string){return request('/api/admin/projects/'+encodeURIComponent(projectId)+'/assignments/'+encodeURIComponent(partnerUserId),{method:'DELETE'});}

export interface EngineeringProjectAssignment {
  project_id:string; partner_user_id:string; access_level:'view'|'edit';
  project_name:string; full_name:string; email:string; created_at:string;
}
export async function listEngineeringProjectAssignments(){
  return (await request<{assignments:EngineeringProjectAssignment[]}>('/api/admin/engineering-project-assignments')).assignments;
}
export async function assignEngineeringProjectPartner(projectId:string,partnerUserId:string,accessLevel:'view'|'edit'){
  return request<{ok:boolean;projectId:string;partnerUserId:string;accessLevel:'view'|'edit'}>('/api/admin/engineering-projects/'+encodeURIComponent(projectId)+'/assignments',{method:'POST',body:JSON.stringify({partnerUserId,accessLevel})});
}
export async function removeEngineeringProjectPartner(projectId:string,partnerUserId:string){
  return request<{ok:boolean;removed:number}>('/api/admin/engineering-projects/'+encodeURIComponent(projectId)+'/assignments/'+encodeURIComponent(partnerUserId),{method:'DELETE'});
}
