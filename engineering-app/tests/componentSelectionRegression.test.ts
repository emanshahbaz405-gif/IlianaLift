/* global describe, expect, it */
import { buildDefaultSpecs } from "../src/lib/elevatorCatalog";
import { selectComponents } from "../src/lib/componentSelection";

describe("component selection data requirements", () => {
  it("uses the person-based 75 kg capacity for rail recommendations", () => {
    const specs = { ...buildDefaultSpecs("passenger"), carMassKg: 600, loadKg: 630 };
    const result = selectComponents(specs, { totalHeightMm: 18000, travelMm: 15000, ratedLoadKg: 8 * 75 });
    expect(result.recommendedRail).toBe("T70");
  });

  it("does not display an invented rope count when manufacturer data is absent", () => {
    const specs = { ...buildDefaultSpecs("passenger"), carMassKg: 600 };
    const result = selectComponents(specs, { totalHeightMm: 18000, travelMm: 15000, ratedLoadKg: 600 });
    const ropeRow = result.rows.find(row => row.id === "ropes");
    expect(ropeRow?.value).toBe("نیازمند دیتاشیت");
    expect(ropeRow?.note.fa).toContain("حداقل نیروی گسیختگی");
  });

  it("displays rope count and MBL ratio only when both are supplied", () => {
    const specs = { ...buildDefaultSpecs("passenger"), carMassKg: 600 };
    const result = selectComponents(specs, { totalHeightMm: 18000, travelMm: 15000, ratedLoadKg: 600, ropes: 6, ropeSafetyFactor: 12.5 });
    expect(result.rows.find(row => row.id === "ropes")?.value).toBe("6 · MBL ratio 12.5");
  });
});
