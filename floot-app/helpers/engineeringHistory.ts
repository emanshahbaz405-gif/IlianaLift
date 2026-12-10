import { useRef, useState, type SetStateAction } from "react";
import type { EngineeringProjectModel } from "./engineeringProjectModel";

export function useEngineeringProjectHistory(initial: () => EngineeringProjectModel) {
  const [project, setProjectState] = useState<EngineeringProjectModel>(initial);
  const past = useRef<EngineeringProjectModel[]>([]);
  const future = useRef<EngineeringProjectModel[]>([]);
  const [, refresh] = useState(0);
  const setProject = (action: SetStateAction<EngineeringProjectModel>) => {
    setProjectState(current => {
      const next = typeof action === "function" ? (action as (value: EngineeringProjectModel) => EngineeringProjectModel)(current) : action;
      if (next !== current) {
        past.current.push(current);
        if (past.current.length > 30) past.current.shift();
        future.current = [];
      }
      return next;
    });
    refresh(value => value + 1);
  };
  const undo = () => {
    setProjectState(current => {
      const previous = past.current.pop();
      if (!previous) return current;
      future.current.push(current);
      return previous;
    });
    refresh(value => value + 1);
  };
  const redo = () => {
    setProjectState(current => {
      const next = future.current.pop();
      if (!next) return current;
      past.current.push(current);
      return next;
    });
    refresh(value => value + 1);
  };
  return { project, setProject, undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0, historyLimit: 30 };
}
