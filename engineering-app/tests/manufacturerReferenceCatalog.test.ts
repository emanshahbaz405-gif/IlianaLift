/* global describe, expect, it */
import { MANUFACTURER_REFERENCE_CATALOG } from "../src/engineering/manufacturerReferenceCatalog";

describe("traceable manufacturer reference catalog", () => {
  it("keeps unique manufacturer/designation records with source and explicit geometry status", () => {
    const ids = MANUFACTURER_REFERENCE_CATALOG.map(item => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of MANUFACTURER_REFERENCE_CATALOG) {
      expect(item.manufacturer.trim().length).toBeGreaterThan(0);
      expect(item.designation.trim().length).toBeGreaterThan(0);
      expect(item.sourceUrl.startsWith("https://")).toBe(true);
      expect(item.sourceDocument.trim().length).toBeGreaterThan(0);
      expect(item.sourceStatus).toBe("catalogue-reference-needs-current-revision-review");
      expect(["reference-data-only", "published-envelope-only"]).toContain(item.geometryStatus);
      expect(item.values.length).toBeGreaterThan(0);
    }
  });

  it("registers the official Donghua C-13T chain dimensions without claiming a sprocket profile", () => {
    const chain = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "donghua-c-13t-14-29");
    expect(chain).toMatchObject({
      manufacturer: "Hangzhou Donghua Chain Group Co., Ltd.",
      partNumber: "C-13T-14.29",
      category: "step-chain",
      geometryStatus: "reference-data-only",
    });
    expect(chain?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Chain pitch", value: 68.4, unit: "mm" }),
      expect.objectContaining({ label: "Roller outside diameter maximum", value: 32, unit: "mm" }),
      expect.objectContaining({ label: "Pin diameter", value: 14.29, unit: "mm" }),
      expect.objectContaining({ label: "Links per step pitch", value: 6 }),
      expect.objectContaining({ label: "Sprocket tooth profile", value: expect.stringContaining("Not published") }),
    ]));
    expect(chain?.note).toContain("not an allowable working load");
  });

  it("retains Bogaert GHRC-13T as a separate escalator-chain reference without a sprocket profile", () => {
    const bogaert = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "bogaert-ghrc-c13t-independent-chain-crosscheck");
    expect(bogaert).toMatchObject({ manufacturer: "Bogaert Transmission", category: "step-chain", geometryStatus: "reference-data-only" });
    expect(bogaert?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Published pin length L", value: 44.9, unit: "mm" }),
      expect.objectContaining({ label: "Published pin length Lc", value: 50.75, unit: "mm" }),
      expect.objectContaining({ label: "Published minimum ultimate tensile strength", value: 127.4, unit: "kN" }),
      expect.objectContaining({ label: "Catalogue chain designation", value: "GHRC-13T" }),
    ]));
    expect(bogaert?.note).toContain("q is mass per metre, not weight per step");
    expect(bogaert?.note).toContain("not a C-13T mating sprocket drawing");
  });

  it("retains SKF C-13T and Otis sprocket data as separate comparison-only sources", () => {
    const skf = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "skf-phc-c13t-independent-chain-crosscheck");
    const otis = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "otis-step-chain-sprocket-comparative-reference");
    expect(skf).toMatchObject({ manufacturer: "SKF", category: "step-chain", geometryStatus: "reference-data-only" });
    expect(skf?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Published pin length L", value: 44.9, unit: "mm" }),
      expect.objectContaining({ label: "Published pin length Lc", value: 50.75, unit: "mm" }),
      expect.objectContaining({ label: "Published minimum ultimate tensile strength", value: 127, unit: "kN" }),
    ]));
    expect(skf?.note).toContain("do not average or silently normalize");
    expect(skf?.note).toContain("mass per metre");
    expect(otis).toMatchObject({ manufacturer: "Otis Elevator Company", category: "sprocket", geometryStatus: "reference-data-only" });
    expect(otis?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "GO195JV1 teeth", value: 16, unit: "teeth" }),
      expect.objectContaining({ label: "GO195BN1 teeth", value: 20, unit: "teeth" }),
    ]));
    expect(otis?.note).toContain("do not state a matching 68.4 mm pitch/32 mm roller interface");
    expect(otis?.note).toContain("none of these tooth counts or diameters may be assigned to the IlianaLift C-13T sprocket");
  });

  it("keeps the Hydronic HL 04.06 large-flow hose table out of MHY4 hose selection", () => {
    const hose = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "hydronic-hl0406-large-hose-selection-reference");
    expect(hose).toMatchObject({
      manufacturer: "Hydronic Lift S.r.l.",
      sourceRevision: "Rev.D · 2010-04",
      geometryStatus: "reference-data-only",
    });
    expect(hose?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Published table minimum pump flow", value: 50, unit: "L/min" }),
      expect.objectContaining({ label: "Published table maximum pump flow", value: 500, unit: "L/min" }),
      expect.objectContaining({ label: "Standard fitting thread form", value: "cylindrical BSP" }),
    ]));
    expect(hose?.note).toContain("does not size or approve a hose for the selected MHY4/MINI 80×5 system");
    expect(hose?.note).toContain("Do not down-select or interpolate from this table");
  });

  it("stores KLEEMANN and GMV 80x5 elevator-jack references as comparison-only, not Hydronic interfaces", () => {
    const kleemann = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "kleemann-kza-80x5-comparative-reference");
    const gmv = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "gmv-1001sl-80x5-comparative-reference");
    expect(kleemann).toMatchObject({ manufacturer: "KLEEMANN", geometryStatus: "reference-data-only" });
    expect(kleemann?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Ram external diameter", value: 80, unit: "mm" }),
      expect.objectContaining({ label: "Cylinder external diameter", value: 114.3, unit: "mm" }),
      expect.objectContaining({ label: "Upper side inlet offset", value: 504, unit: "mm" }),
    ]));
    expect(kleemann?.note).toContain("M30 is the piston-plug screw thread, not a hydraulic port thread");
    expect(gmv).toMatchObject({ manufacturer: "GMV", sourceRevision: "Rev.02 · 2020-02-25", geometryStatus: "reference-data-only" });
    expect(gmv?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Ram diameter", value: 80, unit: "mm" }),
      expect.objectContaining({ label: "Cylinder external diameter", value: 101.6, unit: "mm" }),
      expect.objectContaining({ label: "Fluid interface labels", value: "FIN up/down; FRR fluid recovery fitting; AIR air bleeder" }),
    ]));
    expect(gmv?.note).toContain("does not dimension their port threads");
    expect(gmv?.note).toContain("do not copy GMV interfaces into Hydronic");
  });

  it("keeps the Dongbo C-13T supplier cross-check separate from Donghua C-13T-14.29", () => {
    const dbc = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "dongbo-c13t-dimensional-crosscheck");
    expect(dbc).toMatchObject({
      manufacturer: "Dongbo Chain",
      partNumber: "DBC C-13T",
      category: "step-chain",
      geometryStatus: "reference-data-only",
    });
    expect(dbc?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Published chain pitch", value: 68.4, unit: "mm" }),
      expect.objectContaining({ label: "Published roller diameter", value: 32, unit: "mm" }),
      expect.objectContaining({ label: "Published inner width", value: 21, unit: "mm" }),
      expect.objectContaining({ label: "Published breaking load", value: 13000, unit: "kgf" }),
    ]));
    expect(dbc?.values.find(value => value.label === "Compared with Donghua C-13T")?.value).toContain("0.4 mm difference");
    expect(dbc?.note).toContain("does not state that its breaking-load field uses the same minimum-strength test basis");
    expect(dbc?.note).toContain("does not publish a C-13T escalator-step-chain sprocket drawing");
  });

  it("retains the current MGV25M manufacturer installation constraints", () => {
    const machine = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "montanari-mgv25m-mgv25152803b700");
    expect(machine?.sourceRevision).toBe("Rev11_04_2026");
    expect(machine?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "M20 class 8.8 tightening torque", value: 410, unit: "N·m" }),
      expect.objectContaining({ label: "Installation surface leveling tolerance", value: 0.1, unit: "mm" }),
    ]));
    expect(machine?.note).toContain("210 V / 120 rpm / 5.5 kW");
  });

  it("retains T70/A drawing-level dimensions and explicit mapped tolerances", () => {
    const rail = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "celikray-t70-a");
    expect(rail?.sourceRevision).toBe("Rev01");
    expect(rail?.values.some(value => value.label === "Hole diameter D" && value.value === 13)).toBe(true);
    expect(rail?.tolerances?.find(value => value.dimension === "B1")).toEqual({ dimension: "B1", lowerDeviationMm: -1.5, upperDeviationMm: 1.5 });
    expect(rail?.tolerances?.find(value => value.dimension === "L")).toEqual({ dimension: "L", lowerDeviationMm: -2, upperDeviationMm: 2 });
  });

  it("retains the documented hydraulic catalogue families without fabricating CAD geometry", () => {
    const hydraulic = MANUFACTURER_REFERENCE_CATALOG.filter(item => item.manufacturer === "Blain Hydraulics GmbH");
    expect(hydraulic.map(item => item.designation)).toEqual(expect.arrayContaining(["EV valve · 3/4 inch", "KV1P / KV1S / KV2P / KV2S", "R10 / R10L / R10+DK+ES", "PU60", "PU150", "PU250"]));
    expect(hydraulic.filter(item => item.geometryStatus === "reference-data-only")).toHaveLength(6);
    expect(hydraulic.filter(item => item.geometryStatus === "published-envelope-only")).toHaveLength(0);
    const pu60 = hydraulic.find(item => item.id === "blain-pu60");
    expect(pu60?.values.find(value => value.label === "Length")?.value).toContain("630 (current webpage) / 600 (2025 brochure)");
    expect(pu60?.geometryStatus).toBe("reference-data-only");
    expect(pu60?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Flow range", value: "10–35", unit: "L/min" }),
      expect.objectContaining({ label: "Power range", value: "1.5–2.9", unit: "kW" }),
    ]));
    const ev = hydraulic.find(item => item.id === "blain-ev-3-4");
    expect(ev?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Available models", value: "EV0 / EV1 / EV10 / EV100" }),
      expect.objectContaining({ label: "Up-speed capability EV0 / EV1", value: 0.16, unit: "m/s" }),
    ]));
  });

  it("records the legacy Hydronic MHY4 EV10 envelope and connection alternatives without resolving port coordinates", () => {
    const unit = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "hydronic-mhy4-ev10-3-4");
    expect(unit).toMatchObject({
      manufacturer: "Hydronic Lift S.r.l.",
      designation: "MHY4 power unit with EV10 3/4 inch valve",
      geometryStatus: "published-envelope-only",
      sourceRevision: "Rev.D",
      sourceDate: "2015-09",
    });
    expect(unit?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Length", value: 600, unit: "mm" }),
      expect.objectContaining({ label: "Width", value: 300, unit: "mm" }),
      expect.objectContaining({ label: "Height", value: 640, unit: "mm" }),
      expect.objectContaining({ label: "Pump flow range", value: "8–35", unit: "L/min" }),
      expect.objectContaining({ label: "Hose connection options", value: "M30x2 male; BSP 1/2 in male; BSP 3/4 in male" }),
      expect.objectContaining({ label: "Port coordinate status", value: "Not dimensioned; pressure/return role not assigned" }),
    ]));
  });

  it("registers the published Hydronic 691900G06 rupture-valve envelope and preserves unspecified details", () => {
    const valve = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "hydronic-691900g06-jack-rupture-valve");
    expect(valve).toMatchObject({
      manufacturer: "Hydronic Lift S.r.l.",
      partNumber: "691900G06",
      geometryStatus: "published-envelope-only",
      sourceRevision: "Rev.A",
      sourceDate: "2012-01",
    });
    expect(valve?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Body width", value: 50, unit: "mm" }),
      expect.objectContaining({ label: "Body depth", value: 50, unit: "mm" }),
      expect.objectContaining({ label: "Body height", value: 100, unit: "mm" }),
      expect.objectContaining({ label: "Mounting-hole center spacing", value: 35.5, unit: "mm" }),
      expect.objectContaining({ label: "Lower connection thread", value: "M30×2" }),
      expect.objectContaining({ label: "Flow range", value: "8–23", unit: "L/min" }),
      expect.objectContaining({ label: "Working pressure", value: "up to 50", unit: "bar" }),
    ]));
    expect(valve?.note).toContain("Mounting-hole diameter");
    expect(valve?.note).toContain("not a manufacturing B-rep");
  });

  it("registers Hydronic EV10 valve schematic without inventing pressure or port geometry", () => {
    const valve = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "hydronic-ev10-3-4");
    expect(valve).toMatchObject({
      manufacturer: "Hydronic Lift S.r.l.",
      designation: "EV10 double-speed hydraulic control valve · 3/4 inch",
      category: "hydraulic-valve",
      geometryStatus: "reference-data-only",
      sourceRevision: "M-00-029",
      sourceDate: "2013-07",
    });
    expect(valve?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Nominal valve size", value: "3/4 in" }),
      expect.objectContaining({ label: "Working pressure range", value: "Not published in this document" }),
      expect.objectContaining({ label: "Port coordinate status", value: "Not dimensioned for 3D routing" }),
    ]));
    expect(valve?.values.some(value => value.label === "Working pressure" && typeof value.value === "number")).toBe(false);
  });

  it("registers Hydronic homelift power-unit ranges without inventing a model or CAD envelope", () => {
    const unit = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "hydronic-home-power-units");
    expect(unit).toMatchObject({
      manufacturer: "Hydronic Lift S.r.l.",
      category: "hydraulic-power-unit",
      geometryStatus: "reference-data-only",
    });
    expect(unit?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Pump flow range", value: "8–35", unit: "L/min" }),
      expect.objectContaining({ label: "Motor power range", value: "0.7–4.5", unit: "kW" }),
      expect.objectContaining({ label: "Operating pressure", value: "up to 70", unit: "bar" }),
    ]));
  });

  it("registers Hydronic MINI 80x5 jack dimensions without inventing an order part number", () => {
    const jack = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "hydronic-mini-jack-80x5");
    expect(jack).toMatchObject({
      manufacturer: "Hydronic Lift S.r.l.",
      designation: "MINI hydraulic jack · ram 80×5",
      category: "hydraulic-cylinder",
      partNumber: null,
      sourceRevision: "Rev.08",
      geometryStatus: "reference-data-only",
    });
    expect(jack?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Ram diameter", value: 80, unit: "mm" }),
      expect.objectContaining({ label: "Ram effective area", value: 5027, unit: "mm²" }),
      expect.objectContaining({ label: "Ram structural section area A1", value: 955, unit: "mm²" }),
      expect.objectContaining({ label: "Ram second moment of area J", value: 832200, unit: "mm⁴" }),
      expect.objectContaining({ label: "Cylinder outer diameter", value: 100, unit: "mm" }),
      expect.objectContaining({ label: "Cylinder dimension A", value: 300, unit: "mm" }),
    ]));
  });

  it("registers current Montanari MGV25M Rev11 data and direction-dependent static load limits", () => {
    const machine = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "montanari-mgv25m-mgv25152803b700");
    expect(machine).toMatchObject({
      manufacturer: "Montanari Giulio & C. S.r.l.",
      partNumber: "MGV25152803B700",
      sourceRevision: "Rev11_04_2026",
      sourceDate: "2026-04-16",
      category: "traction-machine",
      geometryStatus: "reference-data-only",
    });
    expect(machine?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Reference rated power", value: 5.5, unit: "kW" }),
      expect.objectContaining({ label: "Reference rated speed", value: 120, unit: "rpm" }),
      expect.objectContaining({ label: "Reference supply voltage", value: 210, unit: "V" }),
      expect.objectContaining({ label: "Rated torque", value: 385, unit: "N·m" }),
      expect.objectContaining({ label: "Maximum torque", value: 665, unit: "N·m" }),
      expect.objectContaining({ label: "Static load · downward rope load direction", value: 3400, unit: "kg" }),
      expect.objectContaining({ label: "Static load · upward rope load direction", value: 1800, unit: "kg" }),
      expect.objectContaining({ label: "Static load · lateral rope load direction", value: 1000, unit: "kg" }),
      expect.objectContaining({ label: "210 mm sheave reference option · not selected for project", value: 210, unit: "mm" }),
      expect.objectContaining({ label: "Machine inertia (manufacturer table I)", value: 0.2, unit: "kg·m²" }),
      expect.objectContaining({ label: "Duty cycle", value: "240 starts/hour · 40% ED (S5)" }),
      expect.objectContaining({ label: "Cooling fan supply", value: 230, unit: "V AC" }),
      expect.objectContaining({ label: "Winding thermal protection", value: "Embedded PTC probe; winding temperature up to 130 °C; fan activation via thermo-contact" }),
      expect.objectContaining({ label: "Brake status monitoring", value: "Two microswitch contacts: one NO and one NC" }),
      expect.objectContaining({ label: "210 mm sheave face width F", value: 106, unit: "mm" }),
      expect.objectContaining({ label: "210 mm sheave compatible rope diameter", value: 6.5, unit: "mm" }),
      expect.objectContaining({ label: "210 mm sheave rope count / pitch", value: "3–8 ropes / 12 mm; 9–10 ropes / 9.5 mm" }),
      expect.objectContaining({ label: "Machine dimension A", value: 568, unit: "mm" }),
      expect.objectContaining({ label: "Machine dimension B · 210/240 mm sheave", value: 303, unit: "mm" }),
      expect.objectContaining({ label: "Brake force", value: "2 × 410 N·m" }),
    ]));
    expect(machine?.note).toContain("direction-dependent");
    expect(machine?.note).toContain("do not generate or approve a manufacturing solid");
  });

  it("registers exact Ropetex TYCLIFT 8SC part codes and source-backed rope properties", () => {
    const eight = MANUFACTURER_REFERENCE_CATALOG.find(item => item.partNumber === "106100804140481");
    const ten = MANUFACTURER_REFERENCE_CATALOG.find(item => item.partNumber === "106101004140481");
    expect(eight?.category).toBe("traction-rope");
    expect(eight?.datasheetUrl).toContain("/download/productpage/7288368");
    expect(eight?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Rope diameter", value: 8, unit: "mm" }),
      expect.objectContaining({ label: "Minimum breaking force", value: 40.8, unit: "kN" }),
      expect.objectContaining({ label: "Mass per metre (converted)", value: 0.2605, unit: "kg/m" }),
    ]));
    expect(ten?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Rope diameter", value: 10, unit: "mm" }),
      expect.objectContaining({ label: "Minimum breaking force", value: 63.8, unit: "kN" }),
      expect.objectContaining({ label: "Mass per metre (converted)", value: 0.407, unit: "kg/m" }),
    ]));
    expect([eight, ten].every(item => item?.sourceRevision === null && item.geometryStatus === "reference-data-only")).toBe(true);
  });


  it("registers multi-supplier EN 853 2SN hose candidates and keeps coupling families separate", () => {
    const gates10 = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "gates-g2-6g2-dn10");
    const gates12 = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "gates-g2-8g2-dn12");
    const parker10 = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "parker-301sn-dn10");
    const parker12 = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "parker-301sn-dn12");
    const parkerFittings = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "parker-43-47-301sn-fitting-family");
    expect(gates10?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Maximum working pressure", value: 33, unit: "MPa" }),
      expect.objectContaining({ label: "Minimum bend radius", value: 65, unit: "mm" }),
    ]));
    expect(gates12?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Maximum working pressure", value: 27.5, unit: "MPa" }),
      expect.objectContaining({ label: "Minimum bend radius", value: 90, unit: "mm" }),
    ]));
    expect(parker10?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Parker fitting series listed for 301SN", value: "43 / 47 (CAT 4400.1); 48 also listed in CAT 4400/UK — exact series depends on approved assembly table" }),
    ]));
    expect(parker12?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Maximum working pressure", value: 27.5, unit: "MPa" }),
    ]));
    expect(parkerFittings?.category).toBe("hydraulic-fitting");
    expect(parkerFittings?.note).toContain("not an individual fitting SKU");
    expect([gates10, gates12, parker10, parker12, parkerFittings].every(item => item?.geometryStatus === "reference-data-only")).toBe(true);
  });

  it("keeps Dongbo C-13T as a non-interchangeability cross-check, not a merged selected chain", () => {
    const crossCheck = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "dongbo-c13t-dimensional-crosscheck");
    expect(crossCheck?.category).toBe("step-chain");
    expect(crossCheck?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: "Published chain pitch", value: 68.4, unit: "mm" }),
      expect.objectContaining({ label: "Published roller diameter", value: 32, unit: "mm" }),
    ]));
    expect(crossCheck?.note).toContain("Do not merge this record");
  });

  it("does not mark catalogue-only references as manufacturer-verified or native CAD imports", () => {
    expect(MANUFACTURER_REFERENCE_CATALOG.every(item => item.sourceStatus === "catalogue-reference-needs-current-revision-review")).toBe(true);
    expect(MANUFACTURER_REFERENCE_CATALOG.every(item => item.geometryStatus !== "native-cad-import")).toBe(true);
  });
});
