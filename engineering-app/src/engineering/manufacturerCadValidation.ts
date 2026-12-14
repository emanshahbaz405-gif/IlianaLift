export type AxisAlignedBoundsMm = { minX:number; maxX:number; minY:number; maxY:number; minZ:number; maxZ:number };
export type ManufacturerEnvelopeCheck = {
  expectedDimensionsMm:[number,number,number];
  measuredDimensionsMm:[number,number,number];
  tolerancesMm:[number,number,number];
  deviationsMm:[number,number,number];
  passed:boolean;
};

/** Compare an imported STEP B-rep's axis-aligned extents with a documented envelope.
 * Dimensions are sorted largest-to-smallest so the check is orientation independent.
 * Tolerances must be supplied from the drawing/reviewer; this function never invents them.
 */
export function validateManufacturerEnvelopeMm(
  bounds:AxisAlignedBoundsMm,
  expectedDimensionsMm:[number,number,number],
  tolerancesMm:[number,number,number]
):ManufacturerEnvelopeCheck {
  const raw=[bounds.maxX-bounds.minX,bounds.maxY-bounds.minY,bounds.maxZ-bounds.minZ];
  if(raw.some(value=>!Number.isFinite(value)||value<=0)) throw new Error("Imported CAD bounds must be finite and have positive extents.");
  if(expectedDimensionsMm.some(value=>!Number.isFinite(value)||value<=0)) throw new Error("Expected manufacturer dimensions must be positive millimetres.");
  if(tolerancesMm.some(value=>!Number.isFinite(value)||value<0)) throw new Error("Explicit non-negative drawing tolerances are required.");
  const measured=[...raw].sort((a,b)=>b-a) as [number,number,number];
  const expectedPairs=expectedDimensionsMm.map((dimension,index)=>({dimension,tolerance:tolerancesMm[index]})).sort((a,b)=>b.dimension-a.dimension);
  const expected=expectedPairs.map(item=>item.dimension) as [number,number,number];
  const tolerances=expectedPairs.map(item=>item.tolerance) as [number,number,number];
  const deviations=measured.map((value,index)=>Math.abs(value-expected[index])) as [number,number,number];
  return {expectedDimensionsMm:expected,measuredDimensionsMm:measured,tolerancesMm:tolerances,deviationsMm:deviations,passed:deviations.every((value,index)=>value<=tolerances[index])};
}
