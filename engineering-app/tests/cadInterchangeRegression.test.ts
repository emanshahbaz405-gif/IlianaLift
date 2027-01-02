import { describe, expect, it } from "vitest";
import {
  exportEngineeringBomCsv,
  exportProjectDxf,
  exportEngineeringDrawingSheetHtml,
  exportProjectIfc4,
  exportProjectObj,
} from "../src/engineering/cadInterchange";
import type { EngineeringPart, EngineeringProjectModel } from "../src/engineering/engineeringProjectModel";
import { liftDesignEngine } from "../src/engineering/liftDesignEngine";

const cubePart = (id: string, exact = true): EngineeringPart => ({
  id,
  kind: "manufacturer-component",
  name: "Rectangular reference component",
  x: 100,
  y: 200,
  z: 300,
  width: 10,
  depth: 20,
  height: 30,
  material: "S235JR",
  editable: true,
  manufacturer: "Example Manufacturer",
  manufacturerPartNumber: "EX-10-20-30",
  sourceReference: "https://manufacturer.example/datasheet.pdf",
  certificationReference: "CERT-REF-01",
  densityKgM3: 7850,
  unitCost: 120,
  currency: "EUR",
  rotationZ: Math.PI / 2,
  ...(exact ? {
    occtMesh: {
      positions: [0,0,0, 10,0,0, 10,20,0, 0,20,0, 0,0,30, 10,0,30, 10,20,30, 0,20,30],
      normals: Array(24).fill(0),
      indices: [0,2,1, 0,3,2, 4,5,6, 4,6,7, 0,1,5, 0,5,4, 1,2,6, 1,6,5, 2,3,7, 2,7,6, 3,0,4, 3,4,7],
      brep: "reference-brep",
      volumeMm3: 6000,
    },
  } : {}),
  manufacturerEvidence: {
    status: exact ? "verified" : "unverified",
    documentTitle: exact ? "Manufacturer dimension sheet" : "Unverified placeholder",
    documentRevision: exact ? "Rev C" : "",
    documentDate: exact ? "2026-10-01" : "",
    reviewedBy: exact ? "Engineering Reviewer" : "",
  },
});

const project = {
  name: "Export regression",
  equipmentType: "elevator",
} as EngineeringProjectModel;

describe("engineering exchange exports", () => {
  it("applies current assembly placement and rotation to OBJ geometry", () => {
    const obj = exportProjectObj([cubePart("rotated")]);
    const vertices = obj.split("\n").filter(line => line.startsWith("v ")).map(line => line.trim().split(/\s+/).slice(1).map(Number));
    expect(vertices).toHaveLength(8);
    const bounds = [0,1,2].map(axis => ({
      min: Math.min(...vertices.map(vertex => vertex[axis])),
      max: Math.max(...vertices.map(vertex => vertex[axis])),
    }));
    expect(bounds).toEqual([{min:95,max:115},{min:205,max:215},{min:300,max:330}]);
  });

  it("exports IFC4 tessellation at the current part placement", () => {
    const ifc = exportProjectIfc4(project, [cubePart("ifc-rotated")]);
    expect(ifc).toContain("IFC4");
    expect(ifc).toContain("(95,205,300)");
    expect(ifc).toContain("(115,215,330)");
  });

  it("exports projected envelope dimensions and labels the DXF geometry as envelopes", () => {
    const dxf = exportProjectDxf([cubePart("dxf-rotated")], "plan");
    expect(dxf).toContain("ENVELOPES");
    expect(dxf).toContain("DIMENSIONS");
    expect(dxf).toContain("20 mm");
    expect(dxf).toContain("10 mm");
    expect(dxf).toContain("LWPOLYLINE");
  });

  it("exports a printable multi-view drawing sheet with revision and explicit manufacturing limitations", () => {
    const html = exportEngineeringDrawingSheetHtml({ ...project, name: "Drawing <fixture>", revision: 7 }, { plan: "<svg xmlns=\\\"http://www.w3.org/2000/svg\\\"><text>Plan</text></svg>", elevation: "<svg>Elevation</svg>", isometric: "<svg>Isometric</svg>", chainReference: "<svg>Chain</svg>", chainLoop: "<svg>Return</svg>" });
    expect(html).toContain("Drawing &lt;fixture&gt;");
    expect(html).toContain("نسخه مدل: 7");
    expect(html).toContain("data:image/svg+xml");
    expect(html).toContain("تلرانس ساخت");
    expect(html).toContain("پلان");
    expect(html).toContain("مرجع ابعادی زنجیر پله‌برقی");
    expect(html).toContain("مسیر حلقه و برگشت زنجیر");
  });

  it("labels C-13T pin envelopes as parametric and non-manufacturing in the BOM", () => {
    const pin: EngineeringPart = {
      ...cubePart("c13t-pin-envelope", false),
      kind: "chain-pin-envelope",
      name: "C-13T pin maximum-dimension envelope",
      width: 14.29,
      depth: 45,
      height: 14.29,
      material: "manufacturer-dimension-maximum-pin-envelope-fit-unverified",
      geometryStatus: "layout-envelope-unverified",
      cadGeometry: {
        kind: "revolve",
        plane: "XZ",
        segments: 48,
        profile: [
          { x: 0, y: -22.5 }, { x: 7.145, y: -22.5 },
          { x: 7.145, y: 22.5 }, { x: 0, y: 22.5 }, { x: 0, y: -22.5 },
        ],
      },
      description: "Parametric revolved maximum-dimension envelope; not a finished pin drawing.",
    };
    const csv = exportEngineeringBomCsv([pin], 12);
    expect(csv).toContain("Geometry Status");
    expect(csv).toContain("Geometry Definition");
    expect(csv).toContain("layout-envelope-unverified");
    expect(csv).toContain("Parametric CAD profile");
    expect(csv).toContain("not a finished pin drawing");
    expect(csv).toContain("Bounding-box estimate");
  });

  it("binds traction calculation values to the exact BOM project revision and blocks stale values", () => {
    const calculation = liftDesignEngine({
      system: "passenger", drive: "traction", floors: 6, travelMm: 18000, ratedPersons: 8,
      carWidthMm: 1100, carDepthMm: 1400, shaftWidthMm: 1800, shaftDepthMm: 1900,
      doorWidthMm: 800, pitMm: 1400, overheadMm: 4200, speedMs: 1, carMassKg: 900,
      balanceFactor: 0.45, efficiency: 0.8, tractionRopeCount: 6, tractionRopeDiameterMm: 10,
      tractionSheaveGrooveCount: 6, tractionRopeLinearMassKgPerM: 0.5,
      tractionRopeMinimumBreakingLoadKN: 40, tractionSheaveDiameterMm: 400,
      tractionSuspensionRatio: 2, tractionRopeDynamicFactor: 1.5,
      tractionRopeTerminationEfficiency: 0.9,
    }).tractionCalculation;
    const current = exportEngineeringBomCsv([cubePart("current")], 7, calculation, 7);
    expect(current).toContain("Traction Calculation Source Revision");
    expect(current).toContain("Peak Sheave Torque N·m");
    expect(current).toContain('"calculated"');
    expect(current).toContain('"7","calculated","2"');
    const stale = exportEngineeringBomCsv([cubePart("stale")], 7, calculation, 6);
    expect(stale).toContain('"stale"');
    expect(stale).not.toContain('"stale","2"');
  });

  it("keeps BOM quantities separate when source evidence differs and declares volume basis", () => {
    const exactA = cubePart("exact-a", true);
    const exactB = { ...cubePart("exact-b", true), name: "Duplicate name" };
    const approximate = cubePart("approximate", false);
    approximate.sourceReference = "unverified-source";
    const csv = exportEngineeringBomCsv([exactA, exactB, approximate], 7);
    const rows = csv.replace(/^\uFEFF/, "").split("\r\n");
    expect(rows).toHaveLength(3);
    expect(csv).toContain("OCCT B-rep volume");
    expect(csv).toContain("Bounding-box estimate");
    expect(csv).toContain("Manufacturer dimension sheet");
    expect(csv).toContain("Rev C");
    expect(csv).toContain("exact-a;exact-b");
    expect(csv).toContain("approximate");
    expect(rows[0]).toContain("Source Project Revision");
    expect(rows.slice(1).every(row => row.includes(',"7",'))).toBe(true);
  });
});
