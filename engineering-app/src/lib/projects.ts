import { isElevatorCategory, type ElevatorCategory, type Specs } from '@/lib/elevatorCatalog';
import { apiUrl } from '@/lib/api';
import {
  createProjectDocument,
  isProjectDocumentV1,
  isValidProjectSpecs,
  type ProjectDocumentV1,
} from '@/lib/projectDocument';

export interface ElevatorProject {
  id: string;
  name: string;
  category: ElevatorCategory;
  specs: Specs;
  schemaVersion: 1;
  revision: number;
  document: ProjectDocumentV1;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectPayload {
  name: string;
  category: ElevatorCategory;
  specs: Specs;
}

export class ProjectConflictError extends Error {
  constructor() {
    super('Project changed on the server. Reload before saving again.');
    this.name = 'ProjectConflictError';
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(init?.headers || {}) },
  });
  if (!response.ok) {
    if (response.status === 401) throw new Error('Authentication required');
    if (response.status === 404) throw new Error('Project not found');
    if (response.status === 409) throw new ProjectConflictError();
    if (response.status === 413) throw new Error('Project payload is too large');
    throw new Error('Project request failed');
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function validateProject(row: ElevatorProject): ElevatorProject {
  if (!isElevatorCategory(row.category) || !isValidProjectSpecs(row.specs)) {
    throw new Error('Unexpected project data');
  }
  const schemaVersion = Number(row.schemaVersion ?? 1);
  const revision = Number(row.revision ?? 1);
  if (schemaVersion !== 1 || !Number.isInteger(revision) || revision < 1) {
    throw new Error('Unsupported project version');
  }
  const document = isProjectDocumentV1(row.document)
    ? row.document
    : createProjectDocument(row.category, row.specs);
  if (document.category !== row.category) throw new Error('Project document does not match its category');
  return { ...row, schemaVersion: 1, revision, document };
}

export async function listProjects(): Promise<ElevatorProject[]> {
  const data = await api<{ projects: ElevatorProject[] }>('/api/projects');
  return data.projects.map(validateProject);
}

export async function getProject(id: string): Promise<ElevatorProject | null> {
  try {
    return validateProject(await api<ElevatorProject>(`/api/projects/${encodeURIComponent(id)}`));
  } catch (error) {
    if (error instanceof Error && error.message === 'Project not found') return null;
    throw error;
  }
}

export async function createProject(input: ProjectPayload): Promise<ElevatorProject> {
  return validateProject(await api<ElevatorProject>('/api/projects', {
    method: 'POST',
    body: JSON.stringify({ ...input, schemaVersion: 1 }),
  }));
}

export async function updateProject(
  id: string,
  input: ProjectPayload,
  expectedRevision: number,
): Promise<ElevatorProject> {
  return validateProject(await api<ElevatorProject>(`/api/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ ...input, schemaVersion: 1, expectedRevision }),
  }));
}

export async function deleteProject(id: string): Promise<void> {
  await api<{ ok: boolean }>(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
