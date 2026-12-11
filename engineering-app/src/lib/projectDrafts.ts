import { isElevatorCategory, type ElevatorCategory, type Specs } from '@/lib/elevatorCatalog';
import { isValidProjectSpecs } from '@/lib/projectDocument';

export interface ProjectDraftV1 {
  schemaVersion: 1;
  userId: string;
  projectId: string | null;
  name: string;
  category: ElevatorCategory;
  specs: Specs;
  savedAt: number;
}

const draftKey = (userId: string, projectId: string | null) =>
  `iliana:project-draft:v1:${encodeURIComponent(userId)}:${projectId ?? 'new'}`;

export function readProjectDraft(projectId: string | null, userId: string): ProjectDraftV1 | null {
  try {
    const raw = window.localStorage.getItem(draftKey(userId, projectId));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<ProjectDraftV1>;
    if (value.schemaVersion !== 1 || value.userId !== userId || value.projectId !== projectId ||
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
    window.localStorage.setItem(draftKey(draft.userId, draft.projectId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearProjectDraft(projectId: string | null, userId: string): void {
  try {
    window.localStorage.removeItem(draftKey(userId, projectId));
  } catch {
    // Draft cleanup is best-effort; the server remains the source of truth.
  }
}
