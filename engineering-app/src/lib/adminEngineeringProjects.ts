import { apiUrl } from '@/lib/api';

export interface AdminEngineeringProject {
  id: string;
  name: string;
  equipmentType: 'elevator' | 'escalator';
  schemaVersion: number;
  revision: number;
  createdAt: string;
  updatedAt: string;
  owner: { userId: string; fullName: string; email?: string | null; phone?: string | null };
}
export interface AdminEngineeringProjectDetail extends AdminEngineeringProject {
  snapshot: { id: string; revision: number; createdAt: string; document: { schemaVersion: number; equipmentType: string; project: Record<string, unknown> } };
}
async function request<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path), { credentials: 'include', headers: { Accept: 'application/json' } });
  if (!response.ok) {
    if (response.status === 401) throw new Error('برای مشاهده پروژه‌ها دوباره وارد شوید.');
    if (response.status === 403) throw new Error('دسترسی مدیر کل لازم است.');
    throw new Error('دریافت اطلاعات پروژه‌ها ناموفق بود.');
  }
  return response.json() as Promise<T>;
}
export async function listAllEngineeringProjects(): Promise<AdminEngineeringProject[]> {
  const data = await request<{ projects: AdminEngineeringProject[] }>('/api/admin/engineering-projects');
  return data.projects;
}
export async function getEngineeringProjectForAdmin(id: string): Promise<AdminEngineeringProjectDetail> {
  return request<AdminEngineeringProjectDetail>(`/api/admin/engineering-projects/${encodeURIComponent(id)}`);
}