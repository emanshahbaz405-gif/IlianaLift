import type { ElevatorCategory, Specs } from '@/lib/elevatorCatalog';

export type View =
  | { name: 'home' }
  | { name: 'auth'; next: View }
  | { name: 'partnerRegister' }
  | { name: 'dashboard' }
  | { name: 'account' }
  | { name: 'newProject' }
  | { name: 'cadWorkspace'; equipmentType?: 'elevator' | 'escalator'; initialCategory?: Exclude<ElevatorCategory, 'escalator'>; initialSpecs?: Specs; initialProjectName?: string; legacyProjectId?: string }
  | { name: 'services' }
  | { name: 'about' }
  | { name: 'contact' }
  | { name: 'products' };

export const PROTECTED_VIEWS: ReadonlySet<View['name']> = new Set(['dashboard', 'account', 'newProject', 'cadWorkspace']);
