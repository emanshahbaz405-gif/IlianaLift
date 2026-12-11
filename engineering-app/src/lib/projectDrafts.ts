import { isElevatorCategory, type ElevatorCategory, type Specs } from '@/lib/elevatorCatalog';
import { isValidProjectSpecs } from '@/lib/projectDocument';

export interface ProjectDraftV1 {
  schemaVersion: 1;
  projectId: string | null;
  name: string;
  category: ElevatorCategory;
  specs: Specs;
  savedAt: number;
}

const draftKey = (projectId: string | null) => `iliana:project-draft:v1:${projectId ?? 'new'}`;

export function readProjectDraft(projectId: string | null): ProjectDraftV1 | null {
  try {
    const raw = window.localStorage.getItem(draftKey(projectId));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<ProjectDraftV1>;
    if (value.schemaVersion !== 1 || value.projectId !== projectId ||
        typeof value.name !== 'string' || value.name.trim().length > 120 ||
        typeof value.category !== 'string' || !isElevatorCategory(value.category) ||
        !isValidProjectSpecs(value.specs) || typeof value.savedAt !== 'number' ||
        !Number.isFinite(value.savedAt)) return null;
    return value as ProjectDraftV1;
  } catch {
    return null;
  }
}

export function saveProjectDraft(draft: ProjectDraftV1): boolean {
  try {
    window.localStorage.setItem(draftKey(draft.projectId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearProjectDraft(projectId: string | null): void {
  try {
    window.localStorage.removeItem(draftKey(projectId));
  } catch {
    // Draft cleanup is best-effort; the server remains the source of truth.
  }
}
