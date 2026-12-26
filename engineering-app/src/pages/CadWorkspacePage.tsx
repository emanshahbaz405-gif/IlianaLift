import type { View } from "@/lib/view";
import { AdvancedCadWorkbench } from "./AdvancedCadWorkbench";

type Props = {
  onNavigate: (view: View) => void;
  equipmentType?: "elevator" | "escalator";
  initialCategory?: Exclude<import("../engineering/elevatorCatalog").ElevatorCategory, "escalator">;
  initialSpecs?: import("../engineering/elevatorCatalog").Specs;
  initialProjectName?: string;
};

/** The active CAD route delegates to the single central engineering workbench. */
export function CadWorkspacePage({ onNavigate, equipmentType = "elevator", initialCategory, initialSpecs, initialProjectName }: Props) {
  return <AdvancedCadWorkbench equipmentType={equipmentType} initialCategory={initialCategory} initialSpecs={initialSpecs} initialProjectName={initialProjectName} onBack={() => onNavigate({ name: "dashboard" })} />;
}
