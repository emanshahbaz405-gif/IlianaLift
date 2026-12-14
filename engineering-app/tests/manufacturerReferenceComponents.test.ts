/* global describe, expect, it */

// Published dimensional references; these are validation fixtures, not a claim
// that the corresponding manufacturer STEP model has been imported.
const t70a = {
  source: "https://www.celikray.com/en/elevator-guide-rails-series-productpage/",
  designation: "T70/A",
  dimensionsMm: { width: 70, height: 65, k: 9 },
  areaCm2: 9.4,
  massKgPerM: 7.379,
  ixCm4: 40.95,
  iyCm4: 18.86,
  wxCm3: 9.169,
  wyCm3: 5.389,
};

const c13t = {
  source: "https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS:TP01005001002002&Product=50-21092015-088647",
  designation: "C-13T-14.29",
  pitchMm: 68.4,
  rollerDiameterMm: 32,
  innerPlateWidthMm: 20.6,
  pinDiameterMm: 14.29,
  pinLengthMm: 45,
  maxPinLengthMm: 50.85,
  bushDiameterMm: 23.5,
  bushFlangeDiameterMm: 28.5,
  bushLengthMm: 40.85,
  plateDepthMm: 38.5,
  plateThicknessMm: 4.8,
  distanceBetweenStepsMm: 410.4,
  minimumTensileStrengthKN: 127.4,
  averageTensileStrengthKN: 140,
  weightPerStepKg: 2.3,
};

describe("manufacturer-published elevator and escalator reference data", () => {
  it("checks T70/A published section properties and mass-per-length unit conversion", () => {
    const areaMm2 = t70a.areaCm2 * 100;
    const ixMm4 = t70a.ixCm4 * 10_000;
    const iyMm4 = t70a.iyCm4 * 10_000;
    const wxMm3 = t70a.wxCm3 * 1_000;
    const wyMm3 = t70a.wyCm3 * 1_000;
    const steelDensityKgPerM3 = 7_850;
    const calculatedMassKgPerM = areaMm2 / 1_000_000 * steelDensityKgPerM3;
    expect(t70a.dimensionsMm).toEqual({ width: 70, height: 65, k: 9 });
    expect(calculatedMassKgPerM).toBeCloseTo(t70a.massKgPerM, 3);
    expect(ixMm4).toBe(409_500);
    expect(iyMm4).toBe(188_600);
    expect(wxMm3).toBe(9_169);
    expect(wyMm3).toBe(5_389);
    expect(ixMm4 / wxMm3).toBeGreaterThan(0);
    expect(iyMm4 / wyMm3).toBeGreaterThan(0);
  });

  it("checks C-13T step-chain dimensional closure and published strength data", () => {
    expect(c13t.distanceBetweenStepsMm / c13t.pitchMm).toBeCloseTo(6, 8);
    expect(c13t.pinDiameterMm).toBeLessThan(c13t.rollerDiameterMm);
    expect(c13t.rollerDiameterMm).toBeLessThan(c13t.pitchMm);
    expect(c13t.bushDiameterMm).toBeGreaterThan(c13t.pinDiameterMm);
    expect(c13t.averageTensileStrengthKN).toBeGreaterThan(c13t.minimumTensileStrengthKN);
    expect(c13t.plateThicknessMm).toBeLessThan(c13t.plateDepthMm);
    expect(c13t.minimumTensileStrengthKN).toBe(127.4);
    expect(c13t.weightPerStepKg).toBe(2.3);
  });
});
