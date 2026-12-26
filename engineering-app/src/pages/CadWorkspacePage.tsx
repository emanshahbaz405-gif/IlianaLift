import type { View } from "@/lib/view";
import { AdvancedCadWorkbench } from "./AdvancedCadWorkbench";

type Props = {
  onNavigate: (view: View) => void;
  equipmentType?: "elevator" | "escalator";
  initialCategory?: Exclude<import("../engineering/elevatorCatalog").ElevatorCategory, "escalator">;
  initialSpecs?: import("../engineering/elevatorCatalog").Specs;
  initialProjectName?: string;
  legacyProjectId?: string;
};

/** The active CAD route delegates to the single central engineering workbench. */
export function CadWorkspacePage({ onNavigate, equipmentType = "elevator", initialCategory, initialSpecs, initialProjectName, legacyProjectId }: Props) {
  return <AdvancedCadWorkbench equipmentType={equipmentType} initialCategory={initialCategory} initialSpecs={initialSpecs} initialProjectName={initialProjectName} legacyProjectId={legacyProjectId} onBack={() => onNavigate({ name: "dashboard" })} />;
}
