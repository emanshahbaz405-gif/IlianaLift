import { supabase } from '@/lib/supabase';
import { isElevatorCategory, type ElevatorCategory, type Specs } from '@/lib/elevatorCatalog';

export interface ElevatorProject {
  id: string;
  name: string;
  category: ElevatorCategory;
  specs: Specs;
  user_id: string;
  created_at: string;
  updated_at: string;
}

interface ProjectRow {
  id: string;
  name: string;
  category: string;
  specs: unknown;
  user_id: string;
  created_at: string;
  updated_at: string;
}

const PROJECT_COLUMNS = 'id, name, category, specs, user_id, created_at, updated_at';

function toProject(row: ProjectRow): ElevatorProject {
  if (!isElevatorCategory(row.category) || typeof row.specs !== 'object' || row.specs === null) {
    throw new Error('Unexpected project data');
  }
  return { ...row, category: row.category, specs: row.specs as Specs };
}

export async function listProjects(): Promise<ElevatorProject[]> {
  const { data, error } = await supabase
    .from('elevator_projects')
    .select(PROJECT_COLUMNS)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return (data as ProjectRow[]).map(toProject);
}

export async function getProject(id: string): Promise<ElevatorProject | null> {
  const { data, error } = await supabase
    .from('elevator_projects')
    .select(PROJECT_COLUMNS)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data ? toProject(data as ProjectRow) : null;
}

export async function createProject(input: {
  name: string;
  category: ElevatorCategory;
  specs: Specs;
}): Promise<ElevatorProject> {
  const { data, error } = await supabase
    .from('elevator_projects')
    .insert({ name: input.name, category: input.category, specs: input.specs })
    .select(PROJECT_COLUMNS)
    .single();

  if (error) throw error;
  return toProject(data as ProjectRow);
}

export async function updateProject(
  id: string,
  input: { name: string; category: ElevatorCategory; specs: Specs }
): Promise<ElevatorProject> {
  const { data, error } = await supabase
    .from('elevator_projects')
    .update({
      name: input.name,
      category: input.category,
      specs: input.specs,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select(PROJECT_COLUMNS)
    .single();

  if (error) throw error;
  return toProject(data as ProjectRow);
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from('elevator_projects').delete().eq('id', id);
  if (error) throw error;
}
