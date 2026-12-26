import type { ElevatorProject } from "@/lib/projects";
import {
  createEngineeringProject,
  DEFAULT_ELEVATOR_PARAMETERS,
  DEFAULT_ESCALATOR_PARAMETERS,
  type EngineeringProjectModel,
} from "./engineeringProjectModel";
import { legacySpecsToLiftParameters } from "./legacyLiftDesignerAdapter";

/** Convert a persisted legacy project without discarding its original specification record. */
export function legacyProjectToEngineeringModel(project: ElevatorProject): EngineeringProjectModel {
  const specs = { ...project.specs };
  const numeric = (key: string, fallback: number) => {
    const value = Number(specs[key]);
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };
  const model = project.category === "escalator"
    ? createEngineeringProject("escalator", project.name, {
        ...DEFAULT_ESCALATOR_PARAMETERS,
        riseMm: numeric("riseMm", DEFAULT_ESCALATOR_PARAMETERS.riseMm),
        inclinationDeg: numeric("angleDeg", DEFAULT_ESCALATOR_PARAMETERS.inclinationDeg),
        stepWidthMm: numeric("stepWidthMm", DEFAULT_ESCALATOR_PARAMETERS.stepWidthMm),
        speedMs: numeric("speedMps", DEFAULT_ESCALATOR_PARAMETERS.speedMs),
      })
    : createEngineeringProject("elevator", project.name, {
        ...DEFAULT_ELEVATOR_PARAMETERS,
        ...legacySpecsToLiftParameters(project.category, specs),
      });

  return {
    ...model,
    legacyDesign: { category: project.category, specs },
    legacySourceProjectId: project.id,
    legacySourceRevision: project.revision,
  };
}
