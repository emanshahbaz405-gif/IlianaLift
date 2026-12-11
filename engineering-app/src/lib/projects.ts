import { isElevatorCategory, type ElevatorCategory, type Specs } from '@/lib/elevatorCatalog';
import { apiUrl } from '@/lib/api';

export interface ElevatorProject {
  id: string;
  name: string;
  category: ElevatorCategory;
  specs: Specs;
  user_id: string;
  created_at: string;
  updated_at: string;
}

interface ProjectPayload { name: string; category: ElevatorCategory; specs: Specs; }
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), { ...init, credentials: 'include', headers: { 'content-type': 'application/json', ...(init?.headers || {}) } });
  if (!response.ok) {
    if (response.status === 401) throw new Error('Authentication required');
    if (response.status === 404) throw new Error('Project not found');
    throw new Error('Project request failed');
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
function validateProject(row: ElevatorProject): ElevatorProject {
  if (!isElevatorCategory(row.category) || typeof row.specs !== 'object' || row.specs === null) throw new Error('Unexpected project data');
  return row;
}
export async function listProjects(): Promise<ElevatorProject[]> {
  const data = await api<{ projects: ElevatorProject[] }>('/api/projects');
  return data.projects.map(validateProject);
}
export async function getProject(id: string): Promise<ElevatorProject | null> {
  try { return validateProject(await api<ElevatorProject>(`/api/projects/${encodeURIComponent(id)}`)); }
  catch (error) { if (error instanceof Error && error.message === 'Project not found') return null; throw error; }
}
export async function createProject(input: ProjectPayload): Promise<ElevatorProject> {
  return validateProject(await api<ElevatorProject>('/api/projects', { method: 'POST', body: JSON.stringify(input) }));
}
export async function updateProject(id: string, input: ProjectPayload): Promise<ElevatorProject> {
  return validateProject(await api<ElevatorProject>(`/api/projects/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(input) }));
}
export async function deleteProject(id: string): Promise<void> {
  await api<{ok:boolean}>(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
