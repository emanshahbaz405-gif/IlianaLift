import type { View } from "@/lib/view";
import { AdvancedCadWorkbench } from "./AdvancedCadWorkbench";

type Props = {
  onNavigate: (view: View) => void;
  equipmentType?: "elevator" | "escalator";
  initialCategory?: import("../engineering/elevatorCatalog").ElevatorCategory;
};

/** The active CAD route delegates to the single central engineering workbench. */
export function CadWorkspacePage({ onNavigate, equipmentType = "elevator", initialCategory }: Props) {
  return <AdvancedCadWorkbench equipmentType={equipmentType} initialCategory={initialCategory} onBack={() => onNavigate({ name: "dashboard" })} />;
}
