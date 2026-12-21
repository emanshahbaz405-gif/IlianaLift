export type ToleranceStackDimension = {
  id: string;
  label: string;
  nominalMm: number;
  lowerDeviationMm: number;
  upperDeviationMm: number;
  direction: 1 | -1;
  sourceDocument?: string;
  sourceRevision?: string;
  verified?: boolean;
};

export type EngineeringToleranceStack = { id: string; name: string; dimensions: ToleranceStackDimension[] };

export type ToleranceStackResult = {
  nominalMm: number;
  worstCaseMinimumMm: number;
  worstCaseMaximumMm: number;
  rssMinimumMm: number;
  rssMaximumMm: number;
  status: "verified" | "unverified";
  unverifiedDimensionIds: string[];
};

export function evaluateToleranceStack(dimensions: ToleranceStackDimension[]): ToleranceStackResult {
  if (!Array.isArray(dimensions) || dimensions.length === 0) {
    throw new Error("زنجیره تلرانس باید حداقل یک بُعد داشته باشد.");
  }
  const ids = dimensions.map(item => String(item.id || "").trim());
  if (ids.some(id => !id) || new Set(ids).size !== ids.length) {
    throw new Error("شناسه ابعاد زنجیره تلرانس باید یکتا و غیرخالی باشد.");
  }

  let nominalMm = 0;
  let worstCaseMinimumMm = 0;
  let worstCaseMaximumMm = 0;
  let rssLowerSquared = 0;
  let rssUpperSquared = 0;
  const unverifiedDimensionIds: string[] = [];

  for (const dimension of dimensions) {
    const values = [dimension.nominalMm, dimension.lowerDeviationMm, dimension.upperDeviationMm];
    if (!values.every(Number.isFinite) || dimension.nominalMm < 0 || dimension.lowerDeviationMm > dimension.upperDeviationMm || ![1, -1].includes(dimension.direction)) {
      throw new Error("مقادیر اسمی، انحراف‌ها یا جهت یکی از ابعاد زنجیره تلرانس معتبر نیست.");
    }
    const signedNominal = dimension.direction * dimension.nominalMm;
    const signedLower = dimension.direction === 1 ? dimension.lowerDeviationMm : -dimension.upperDeviationMm;
    const signedUpper = dimension.direction === 1 ? dimension.upperDeviationMm : -dimension.lowerDeviationMm;
    nominalMm += signedNominal;
    worstCaseMinimumMm += signedNominal + signedLower;
    worstCaseMaximumMm += signedNominal + signedUpper;
    rssLowerSquared += signedLower * signedLower;
    rssUpperSquared += signedUpper * signedUpper;

    const hasSource = Boolean(String(dimension.sourceDocument || "").trim() && String(dimension.sourceRevision || "").trim());
    if (!dimension.verified || !hasSource) unverifiedDimensionIds.push(dimension.id);
  }

  return {
    nominalMm,
    worstCaseMinimumMm,
    worstCaseMaximumMm,
    rssMinimumMm: nominalMm - Math.sqrt(rssLowerSquared),
    rssMaximumMm: nominalMm + Math.sqrt(rssUpperSquared),
    status: unverifiedDimensionIds.length ? "unverified" : "verified",
    unverifiedDimensionIds,
  };
}

export type FitClearanceResult = {
  nominalClearanceMm: number;
  minimumClearanceMm: number;
  maximumClearanceMm: number;
  fit: "clearance" | "transition" | "interference";
  status: "verified" | "unverified";
};

export function evaluateHoleShaftFit(
  hole: ToleranceStackDimension,
  shaft: ToleranceStackDimension,
): FitClearanceResult {
  for (const item of [hole, shaft]) {
    const values = [item.nominalMm, item.lowerDeviationMm, item.upperDeviationMm];
    if (!values.every(Number.isFinite) || item.nominalMm <= 0 || item.lowerDeviationMm > item.upperDeviationMm) {
      throw new Error("ابعاد و حدود تلرانس سوراخ و محور باید معتبر باشند.");
    }
  }
  const nominalClearanceMm = hole.nominalMm - shaft.nominalMm;
  const minimumClearanceMm = hole.nominalMm + hole.lowerDeviationMm - (shaft.nominalMm + shaft.upperDeviationMm);
  const maximumClearanceMm = hole.nominalMm + hole.upperDeviationMm - (shaft.nominalMm + shaft.lowerDeviationMm);
  const fit = minimumClearanceMm > 0 ? "clearance" : maximumClearanceMm < 0 ? "interference" : "transition";
  const hasEvidence = (item: ToleranceStackDimension) => Boolean(item.verified && String(item.sourceDocument || "").trim() && String(item.sourceRevision || "").trim());
  return {
    nominalClearanceMm,
    minimumClearanceMm,
    maximumClearanceMm,
    fit,
    status: hasEvidence(hole) && hasEvidence(shaft) ? "verified" : "unverified",
  };
}
