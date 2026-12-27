/* global describe, expect, it */
import type { EngineeringPart } from "../src/engineering/engineeringProjectModel";
import { classifyDoorCollisionPair, inspectDoorMechanismMotionCollisions } from "../src/engineering/doorMechanismCollisionReport";

const part = (id: string, kind: string, values: Partial<EngineeringPart> = {}): EngineeringPart => ({
  id, kind, name: id, x: 0, y: 0, z: 0, width: 100, depth: 40, height: 2000,
  material: "test", editable: false, ...values,
});

describe("categorized exact door-motion collision reporting", () => {
  const leaf = part("leaf-a", "door-leaf");
  it("classifies leaf-to-leaf, frame, cabin and operator pairs independently", () => {
    expect(classifyDoorCollisionPair(leaf, part("leaf-b", "door-leaf"))).toBe("leaf");
    expect(classifyDoorCollisionPair(leaf, part("frame", "door-frame"))).toBe("frame");
    expect(classifyDoorCollisionPair(leaf, part("car", "car"))).toBe("cabin");
    expect(classifyDoorCollisionPair(leaf, part("operator", "door-operator"))).toBe("operator");
  });

  it("uses component role metadata when the CAD kind is generic", () => {
    expect(classifyDoorCollisionPair(leaf, part("frame-1", "component", { componentRole: "door-frame" }))).toBe("frame");
    expect(classifyDoorCollisionPair(leaf, part("cab-1", "component", { componentRole: "cabin-wall-panel" }))).toBe("cabin");
  });

  it("blocks invalid travel without attempting a geometry check", async () => {
    let calls = 0;
    const result = await inspectDoorMechanismMotionCollisions([leaf], 0, 7, async () => {
      calls++;
      throw new Error("must not be called");
    });
    expect(result.status).toBe("blocked");
    expect(result.sampledFrames).toBe(0);
    expect(calls).toBe(0);
  });
});
