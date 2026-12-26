import { useCallback, useRef, useState, type SetStateAction } from "react";
import type { EngineeringProjectModel } from "./engineeringProjectModel";

export function useEngineeringProjectHistory(initial: () => EngineeringProjectModel) {
  const [project, setProjectState] = useState<EngineeringProjectModel>(initial);
  const projectRef = useRef(project);
  const past = useRef<EngineeringProjectModel[]>([]);
  const future = useRef<EngineeringProjectModel[]>([]);
  const [, refresh] = useState(0);
  const setProject = useCallback((action: SetStateAction<EngineeringProjectModel>) => {
    const current = projectRef.current;
    const next = typeof action === "function" ? (action as (value: EngineeringProjectModel) => EngineeringProjectModel)(current) : action;
    if (next !== current) {
      past.current.push(current);
      if (past.current.length > 30) past.current.shift();
      future.current = [];
      projectRef.current = next;
      setProjectState(next);
      refresh(value => value + 1);
    }
  }, []);
  const undo = () => {
    const previous = past.current.pop();
    if (!previous) return;
    future.current.push(projectRef.current);
    projectRef.current = previous;
    setProjectState(previous);
    refresh(value => value + 1);
  };
  const redo = () => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(projectRef.current);
    projectRef.current = next;
    setProjectState(next);
    refresh(value => value + 1);
  };
  const getCurrentProject = () => projectRef.current;
  return { project, setProject, getCurrentProject, undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0, historyLimit: 30 };
}
