/* global describe, expect, it */
import { validateShaftWizard } from "../src/engineering/shaftWizardValidation";
import type { LiftDesignInput } from "../src/engineering/liftDesignEngine";

const validInput: LiftDesignInput = {
  system:"passenger", drive:"traction", floors:6, travelMm:18000, ratedPersons:8,
  carWidthMm:1100, carDepthMm:1400, shaftWidthMm:1800, shaftDepthMm:1900,
  doorWidthMm:800, pitMm:1400, overheadMm:4200, speedMs:1, carMassKg:900,
  balanceFactor:.45, efficiency:.8
};

describe("elevator design wizard validation",()=>{
  it("accepts a coherent baseline and returns the shared calculation result",()=>{
    const result=validateShaftWizard(validInput);
    expect(result.errors).toEqual([]);
    expect(result.calculation.ratedLoadKg).toBe(600);
    expect(result.calculation.averageFloorRiseMm).toBe(3600);
    expect(result.calculation.calculationModelVersion).toBe("preliminary-2");
    expect(result.calculation.assumptions.some(item=>item.id==="rated-load-per-person")).toBe(true);
  });

  it("requires explicit kilogram capacity for freight and other non-person-rated systems",()=>{
    const missing=validateShaftWizard({...validInput,system:"freight",ratedLoadKg:undefined});
    expect(missing.stepErrors[0]).toContain("برای آسانسورهای غیرنفر‌بر، ظرفیت بار اسمی باید به‌صورت کیلوگرم و صریح وارد شود.");
    const explicit=validateShaftWizard({...validInput,system:"freight",ratedLoadKg:2000});
    expect(explicit.errors).toEqual([]);
    expect(explicit.calculation.ratedLoadKg).toBe(2000);
    expect(explicit.calculation.ratedLoadBasis).toBe("explicit-load");
  });

  it("validates MR/MRL machine envelopes and machine placement against the selected space", () => {
    const mr = validateShaftWizard({ ...validInput, machineRoomArrangement: "mr", machineRoomWidthMm: 2200, machineRoomDepthMm: 2300, tractionMachineWidthMm: 700, tractionMachineDepthMm: 800, tractionMachineXmm: 1800 });
    expect(mr.stepErrors[2]).toContain("پاکت ماشین کششی در محدوده موتورخانه یا فضای بالاسری قابل جانمایی نیست.");
    const invalidMrl = validateShaftWizard({ ...validInput, machineRoomArrangement: "mrl", tractionMachineHeightMm: 5000 });
    expect(invalidMrl.stepErrors[2]).toContain("ارتفاع پاکت ماشین MRL از فضای بالاسری واردشده بیشتر است.");
  });

  it("requires explicit dimensions for a separate MR machine room and accepts a fully dimensioned envelope", () => {
    const missingRoom = validateShaftWizard({ ...validInput, machineRoomArrangement: "mr" });
    expect(missingRoom.stepErrors[2]).toContain("برای آرایش MR، عرض، عمق و ارتفاع موتورخانه باید صریح وارد شوند.");

    const dimensionedRoom = validateShaftWizard({
      ...validInput,
      machineRoomArrangement: "mr",
      machineRoomWidthMm: 2200,
      machineRoomDepthMm: 2300,
      machineRoomHeightMm: 2400,
      tractionMachineWidthMm: 700,
      tractionMachineDepthMm: 800,
      tractionMachineHeightMm: 600,
      tractionMachineXmm: 750,
      tractionMachineYmm: 750,
    });
    expect(dimensionedRoom.stepErrors[2]).toEqual([]);
  });

  it("blocks invalid geometry and assigns errors to the geometry step",()=>{
    const result=validateShaftWizard({...validInput,shaftWidthMm:1000,carWidthMm:1100,doorWidthMm:1200});
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.stepErrors[1].length).toBeGreaterThan(0);
  });

  it("blocks invalid travel and terminal spaces in the final step",()=>{
    const result=validateShaftWizard({...validInput,travelMm:0,pitMm:0,overheadMm:-1});
    expect(result.stepErrors[2]).toHaveLength(3);
  });

  it("keeps preliminary clearance screening as a warning, not a standards claim",()=>{
    const result=validateShaftWizard({...validInput,shaftWidthMm:1180});
    expect(result.errors).toEqual([]);
    expect(result.warnings.some(item=>item.includes("هشدار غربالگری"))).toBe(true);
  });

  it("validates optional counterweight and buffer envelopes in their corresponding steps",()=>{
    const counterweight=validateShaftWizard({...validInput,counterweightWidthMm:1800});
    expect(counterweight.stepErrors[1]).toContain("عرض پاکت وزنه تعادل باید از عرض چاه کمتر باشد.");
    const buffer=validateShaftWizard({...validInput,bufferDepthMm:2000});
    expect(buffer.stepErrors[2]).toContain("عمق پاکت بافر نمی‌تواند از عمق چاه بیشتر باشد.");
  });

  it("rejects fractional floor counts and out-of-range efficiency",()=>{
    const result=validateShaftWizard({...validInput,floors:5.5,efficiency:1.2});
    expect(result.stepErrors[0].length).toBeGreaterThan(0);
  });
});
