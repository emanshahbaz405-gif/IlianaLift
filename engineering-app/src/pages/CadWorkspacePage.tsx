import type { View } from "@/lib/view";
import { AdvancedCadWorkbench } from "./AdvancedCadWorkbench";

type Props = {
  onNavigate: (view: View) => void;
  equipmentType?: "elevator" | "escalator";
};

/** The active CAD route delegates to the single central engineering workbench. */
export function CadWorkspacePage({ onNavigate, equipmentType = "elevator" }: Props) {
  return <AdvancedCadWorkbench equipmentType={equipmentType} onBack={() => onNavigate({ name: "dashboard" })} />;
}
