export type Vector3Mm = { x: number; y: number; z: number };

export type ElevatorTractionDefinition = {
  kind: "elevator-traction";
  reeving: "1:1" | "2:1";
  sheavePitchRadiusMm: number;
  ropeCount: number;
  carSuspensionPoints: Vector3Mm[];
  counterweightSuspensionPoints: Vector3Mm[];
  initialCarZMm: number;
  initialCounterweightZMm: number;
  carTravelMinZMm: number;
  carTravelMaxZMm: number;
  counterweightTravelMinZMm: number;
  counterweightTravelMaxZMm: number;
  shaftPitFloorZMm: number;
  shaftOverheadCeilingZMm: number;
  carHeightMm: number;
  requiredPitClearanceMm: number;
  requiredOverheadClearanceMm: number;
};

export type ElevatorTractionPose = {
  sheaveAngleRad: number;
  carZMm: number;
  counterweightZMm: number;
  carDisplacementMm: number;
  counterweightDisplacementMm: number;
  ropeLinearTravelMm: number;
  reeving: "1:1" | "2:1";
  ropeCount: number;
  carSuspensionPoints: Vector3Mm[];
  counterweightSuspensionPoints: Vector3Mm[];
};

const finitePositive = (value: number, label: string): void => {
  if (!Number.isFinite(value) || value <= 0) throw new Error(label + " must be a finite positive value.");
};
const validateTravel = (value: number, min: number, max: number, label: string): void => {
  if (![value, min, max].every(Number.isFinite) || min >= max) throw new Error(label + " travel limits are invalid.");
  if (value < min - 1e-8 || value > max + 1e-8) throw new Error(label + " exceeds its hard travel limits.");
};

export function validateElevatorTractionDefinition(definition: ElevatorTractionDefinition): void {
  if (definition.reeving !== "1:1" && definition.reeving !== "2:1") throw new Error("Unsupported elevator reeving ratio.");
  finitePositive(definition.sheavePitchRadiusMm, "Traction sheave pitch radius");
  if (!Number.isInteger(definition.ropeCount) || definition.ropeCount < 1) throw new Error("Rope count must be a positive integer.");
  if (definition.carSuspensionPoints.length !== definition.ropeCount || definition.counterweightSuspensionPoints.length !== definition.ropeCount) {
    throw new Error("Every suspension rope must have one car point and one counterweight point.");
  }
  for (const point of [...definition.carSuspensionPoints, ...definition.counterweightSuspensionPoints]) {
    if (![point.x, point.y, point.z].every(Number.isFinite)) throw new Error("Suspension points must have finite coordinates.");
  }
  validateTravel(definition.initialCarZMm, definition.carTravelMinZMm, definition.carTravelMaxZMm, "Car");
  validateTravel(definition.initialCounterweightZMm, definition.counterweightTravelMinZMm, definition.counterweightTravelMaxZMm, "Counterweight");
  finitePositive(definition.carHeightMm, "Car height");
  if (![definition.shaftPitFloorZMm, definition.shaftOverheadCeilingZMm, definition.requiredPitClearanceMm, definition.requiredOverheadClearanceMm].every(Number.isFinite) ||
      definition.requiredPitClearanceMm < 0 || definition.requiredOverheadClearanceMm < 0 ||
      definition.shaftOverheadCeilingZMm <= definition.shaftPitFloorZMm) throw new Error("Shaft pit and overhead envelope are invalid.");
  if (definition.carTravelMinZMm < definition.shaftPitFloorZMm + definition.requiredPitClearanceMm - 1e-8 ||
      definition.carTravelMaxZMm + definition.carHeightMm + definition.requiredOverheadClearanceMm > definition.shaftOverheadCeilingZMm + 1e-8) {
    throw new Error("Car travel limits violate the shaft pit or overhead clearance envelope.");
  }
}

export function solveElevatorTractionPose(
  definition: ElevatorTractionDefinition,
  sheaveAngleRad: number,
): ElevatorTractionPose {
  validateElevatorTractionDefinition(definition);
  if (!Number.isFinite(sheaveAngleRad)) throw new Error("Sheave angle must be finite.");
  const reevingFactor = definition.reeving === "1:1" ? 1 : 2;
  const ropeLinearTravelMm = definition.sheavePitchRadiusMm * sheaveAngleRad;
  const carDisplacementMm = -ropeLinearTravelMm / reevingFactor;
  const counterweightDisplacementMm = ropeLinearTravelMm / reevingFactor;
  const carZMm = definition.initialCarZMm + carDisplacementMm;
  const counterweightZMm = definition.initialCounterweightZMm + counterweightDisplacementMm;
  validateTravel(carZMm, definition.carTravelMinZMm, definition.carTravelMaxZMm, "Car");
  validateTravel(counterweightZMm, definition.counterweightTravelMinZMm, definition.counterweightTravelMaxZMm, "Counterweight");
  return {
    sheaveAngleRad, carZMm, counterweightZMm, carDisplacementMm, counterweightDisplacementMm,
    ropeLinearTravelMm, reeving: definition.reeving, ropeCount: definition.ropeCount,
    carSuspensionPoints: definition.carSuspensionPoints.map(point => ({ ...point, z: point.z + carDisplacementMm })),
    counterweightSuspensionPoints: definition.counterweightSuspensionPoints.map(point => ({ ...point, z: point.z + counterweightDisplacementMm })),
  };
}

export type EscalatorTrackDefinition = {
  kind: "escalator-chain";
  /** Ordered millimetre coordinates of the closed chain centerline. */
  closedPath: Vector3Mm[];
  /** Generate the centerline from the drive and idler sprocket pitch circles instead of using closedPath. */
  generateFromSprocketCenters?: boolean;
  chainPitchMm: number;
  sprocketToothCount: number;
  driveSprocketCenter: Vector3Mm;
  idlerSprocketCenter: Vector3Mm;
  chainSpacingMm: number;
  rollerAxleOffsetMm: number;
  /** Optional documented/configured roller outside diameter; omitted means no roller solids are fabricated. */
  rollerDiameterMm?: number;
  /** Explicit manufacturer chain selection; it does not imply a matching sprocket tooth profile. */
  manufacturerProfileId?: string;
  manufacturerStepDistanceMm?: number;
  manufacturerLinksPerStepPitch?: number;
  manufacturerAttachmentType?: string;
  /** Axial width of each roller; required together with diameter to create a cylinder. */
  rollerWidthMm?: number;
  /** Parametric guide profile; not a manufacturer section unless supported by a source drawing. */
  guideRailProfileMm?: { baseWidthMm: number; baseThicknessMm: number; webWidthMm: number; webHeightMm: number };
  initialChainPhaseMm?: number;
  driveSprocketPhaseOffsetRad?: number;
  idlerSprocketPhaseOffsetRad?: number;
  /** Measured opening width of a sprocket tooth pocket; omit until sourced from a drawing. */
  sprocketToothPocketWidthMm?: number;
  /** Signed design gap between the roller tread and rail running surface; 0 means nominal contact. */
  rollerRailClearanceMm?: number;
};

export type EscalatorChainManufacturerProfile = {
  id: string;
  manufacturer: string;
  designation: string;
  partNumber: string;
  sourceUrl: string;
  cadListingUrl?: string;
  sourceRevision: string | null;
  sourceDocument: string;
  pitchMm: number;
  rollerDiameterMm: number;
  innerPlateWidthMm: number;
  pinDiameterMm: number;
  pinLengthMaxMm: number;
  pinOverallLengthMaxMm: number;
  bushDiameterD3Mm?: number;
  bushDiameterD4Mm?: number;
  bushLengthMaxMm?: number;
  bushDimensionNote: string;
  rollerLinkOuterWidthMm?: number;
  plateHeightMm: number;
  plateThicknessMm: number;
  stepDistanceMm: number;
  linksPerStepPitch: number;
  attachmentType?: string;
  minimumBreakingLoadKN: number;
  averageBreakingLoadKN?: number;
  massPerStepKg?: number;
  assemblyLimitations: string;
  sprocketToothProfileStatus: "not-published-in-sourced-chain-datasheet";
};

export const ESCALATOR_CHAIN_MANUFACTURER_PROFILES: readonly EscalatorChainManufacturerProfile[] = [
  {
    id: "donghua-c-13t-14-29",
    manufacturer: "Hangzhou Donghua Chain Group Co., Ltd.",
    designation: "C-13T escalator step chain",
    partNumber: "C-13T-14.29",
    sourceUrl: "https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf",
    cadListingUrl: "https://www.traceparts.com/en/product/hangzhou-donghua-chain-group-coltd-escalator-step-chains?CatalogPath=TRACEPARTS%3ATP01005001002002&Product=50-21092015-088647",
    sourceRevision: null,
    pitchMm: 68.4,
    rollerDiameterMm: 32,
    innerPlateWidthMm: 20.6,
    pinDiameterMm: 14.29,
    pinLengthMaxMm: 45,
    pinOverallLengthMaxMm: 50.85,
    bushDiameterD3Mm: 23.5,
    bushDiameterD4Mm: 28.5,
    bushLengthMaxMm: 40.85,
    plateHeightMm: 38.5,
    plateThicknessMm: 4.8,
    stepDistanceMm: 410.4,
    linksPerStepPitch: 6,
    minimumBreakingLoadKN: 127.4,
    averageBreakingLoadKN: 140,
    massPerStepKg: 2.3,
    sourceDocument: "Donghua official Escalator Step Chains · C-13T dimensional table",
    bushDimensionNote: "Donghua labels d3 and d4 as bush diameters; preserve the source labels and do not infer ID/OD fit.",
    assemblyLimitations: "Plate contour and hole fit, roller axial width, bush fit and attachment geometry, and matched sprocket tooth profile remain unresolved.",
    sprocketToothProfileStatus: "not-published-in-sourced-chain-datasheet",
  },
  {
    id: "isb-t66-type-i",
    manufacturer: "I.S.B. Industries",
    designation: "T66 · Type I escalator step chain",
    partNumber: "T66",
    sourceUrl: "https://planetazip.ru/wp-content/uploads/2023/04/jeskalatornye-shagovye-cepi.pdf#page=8",
    sourceRevision: "I.S.B. catalogue · printed page 149",
    sourceDocument: "I.S.B. Industries Escalator Step Chains · printed p.149 · T66 dimensional table",
    pitchMm: 66.667,
    rollerDiameterMm: 28,
    innerPlateWidthMm: 25.4,
    pinDiameterMm: 14.29,
    pinLengthMaxMm: 51.4,
    pinOverallLengthMaxMm: 56,
    bushDiameterD3Mm: 21,
    bushDimensionNote: "Table d3=21 mm is retained as a source-labelled bush dimension; ID/OD interpretation and axial length are not inferred. d4=27 mm is the outer width of the roller link, not a confirmed bush diameter.",
    rollerLinkOuterWidthMm: 27,
    plateHeightMm: 38,
    plateThicknessMm: 4.8,
    stepDistanceMm: 400,
    linksPerStepPitch: 6,
    attachmentType: "I",
    minimumBreakingLoadKN: 147,
    assemblyLimitations: "Plate contour and hole fit, bush fit/axial length, Type I attachment and step-axle geometry, and a matched sprocket tooth profile remain unresolved.",
    sprocketToothProfileStatus: "not-published-in-sourced-chain-datasheet",
  },
  {
    id: "isb-t66h-type-ii",
    manufacturer: "I.S.B. Industries",
    designation: "T66H · Type II escalator step chain",
    partNumber: "T66H",
    sourceUrl: "https://planetazip.ru/wp-content/uploads/2023/04/jeskalatornye-shagovye-cepi.pdf#page=8",
    sourceRevision: "I.S.B. catalogue · printed page 149",
    sourceDocument: "I.S.B. Industries Escalator Step Chains · printed p.149 · T66H dimensional table",
    pitchMm: 66.667,
    rollerDiameterMm: 28,
    innerPlateWidthMm: 25.4,
    pinDiameterMm: 14.29,
    pinLengthMaxMm: 54.1,
    pinOverallLengthMaxMm: 59.1,
    bushDiameterD3Mm: 21,
    bushDimensionNote: "Table d3=21 mm is retained as a source-labelled bush dimension; ID/OD interpretation and axial length are not inferred. d4=27 mm is the outer width of the roller link, not a confirmed bush diameter.",
    rollerLinkOuterWidthMm: 27,
    plateHeightMm: 42.2,
    plateThicknessMm: 5.6,
    stepDistanceMm: 400,
    linksPerStepPitch: 6,
    attachmentType: "II",
    minimumBreakingLoadKN: 215.6,
    assemblyLimitations: "Plate contour and hole fit, bush fit/axial length, Type II attachment and step-axle geometry, and a matched sprocket tooth profile remain unresolved.",
    sprocketToothProfileStatus: "not-published-in-sourced-chain-datasheet",
  },
] as const;

export function applyEscalatorChainManufacturerProfile(
  definition: EscalatorTrackDefinition,
  profileId: string,
): EscalatorTrackDefinition {
  const profile = ESCALATOR_CHAIN_MANUFACTURER_PROFILES.find(item => item.id === profileId);
  if (!profile) throw new Error("Unknown escalator chain manufacturer profile: " + profileId);
  return {
    ...definition,
    manufacturerProfileId: profile.id,
    manufacturerStepDistanceMm: profile.stepDistanceMm,
    manufacturerLinksPerStepPitch: profile.linksPerStepPitch,
    manufacturerAttachmentType: profile.attachmentType,
    chainPitchMm: profile.pitchMm,
    rollerDiameterMm: profile.rollerDiameterMm,
    // The catalog's b1 is the width between inner plates, not roller width.
    // Do not preserve an earlier placeholder roller width as manufacturer data.
    rollerWidthMm: undefined,
    // A chain drawing is not a sprocket tooth drawing. Clear any prior
    // placeholder pocket width so it cannot be mistaken for sourced tooth geometry.
    sprocketToothPocketWidthMm: undefined,
  };
}

export type EscalatorSprocketTrackGeometry = {
  closedPath: Vector3Mm[];
  driveSprocketRadiusMm: number;
  idlerSprocketRadiusMm: number;
  forwardRunCenterline: Vector3Mm[];
  returnRunCenterline: Vector3Mm[];
  driveSprocketArc: Vector3Mm[];
  idlerSprocketArc: Vector3Mm[];
  driveSprocketToothPitchPoints: Vector3Mm[];
  idlerSprocketToothPitchPoints: Vector3Mm[];
  guideRailCenterlines: { left: Vector3Mm[]; right: Vector3Mm[] };
  pitchArcSegments: Array<{ sprocket: "drive" | "idler"; startSegmentIndex: number; segmentCount: number; center: Vector3Mm; radiusMm: number; startAngleRad: number; direction: -1 | 1; toothCount: number }>;
};

export type EscalatorChainPose = {
  pathLengthMm: number;
  linkCount: number;
  chainTravelMm: number;
  driveSprocketRadiusMm: number;
  idlerSprocketRadiusMm: number;
  driveSprocketAngleRad: number;
  linkPositions: Vector3Mm[];
  leftChainLinkPositions: Vector3Mm[];
  rightChainLinkPositions: Vector3Mm[];
  stepRollerPairs: Array<{ leading: Vector3Mm; trailing: Vector3Mm }>;
  rollerEnvelopeCenters?: Vector3Mm[];
  rollerDiameterMm?: number;
  rollerWidthMm?: number;
  sprocketTrackGeometry?: EscalatorSprocketTrackGeometry;
  manufacturerProfileId?: string;
  manufacturerStepDistanceMm?: number;
  manufacturerLinksPerStepPitch?: number;
  manufacturerAttachmentType?: string;
  driveSprocketRotationRad: number;
  idlerSprocketRotationRad: number;
  driveSprocketToothPositions: Vector3Mm[];
  idlerSprocketToothPositions: Vector3Mm[];
  rollerRailContact: { status: "not-configured" | "nominal-contact" | "clearance"; nominalGapMm?: number };
  sprocketEngagement: {
    drive: { engagedRollerCount: number; maxAngularPhaseErrorRad: number; maxRadialPitchDeviationMm: number; maxTangentialPhaseOffsetMm: number; remainingSideClearanceMm?: number; contactState: "unverified" | "pocket-clearance-only" | "nominal-flank-contact" | "phase-interference" };
    idler: { engagedRollerCount: number; maxAngularPhaseErrorRad: number; maxRadialPitchDeviationMm: number; maxTangentialPhaseOffsetMm: number; remainingSideClearanceMm?: number; contactState: "unverified" | "pocket-clearance-only" | "nominal-flank-contact" | "phase-interference" };
    phaseToleranceRad?: number;
    phaseAligned?: boolean;
    toothPocketClearanceMm?: number;
  };
};

const distance3 = (a: Vector3Mm, b: Vector3Mm): number => Math.hypot(b.x-a.x, b.y-a.y, b.z-a.z);
const lerp3 = (a: Vector3Mm, b: Vector3Mm, t: number): Vector3Mm => ({ x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t, z: a.z+(b.z-a.z)*t });


function sampleChainPitchPath(
  path: Vector3Mm[],
  distanceMm: number,
  cumulative: number[],
  total: number,
  pitchArcSegments: EscalatorSprocketTrackGeometry["pitchArcSegments"] = [],
): Vector3Mm {
  const wrapped = ((distanceMm % total) + total) % total;
  let segment = cumulative.findIndex((end, index) => index > 0 && wrapped <= end);
  if (segment < 1) segment = cumulative.length - 1;
  const startDistance = cumulative[segment - 1];
  const segmentLength = cumulative[segment] - startDistance;
  const t = segmentLength > 0 ? (wrapped - startDistance) / segmentLength : 0;
  const arc = pitchArcSegments.find(item => segment >= item.startSegmentIndex && segment < item.startSegmentIndex + item.segmentCount);
  if (arc) {
    const toothAngle = Math.PI * 2 / arc.toothCount;
    const localPitchIndex = segment - arc.startSegmentIndex + t;
    const angle = arc.startAngleRad + arc.direction * localPitchIndex * toothAngle;
    return {
      x: arc.center.x + Math.cos(angle) * arc.radiusMm,
      y: arc.center.y,
      z: arc.center.z + Math.sin(angle) * arc.radiusMm,
    };
  }
  return lerp3(path[segment - 1], path[segment], t);
}

export function buildEscalatorSprocketTrackGeometry(
  definition: Pick<EscalatorTrackDefinition, "chainPitchMm" | "sprocketToothCount" | "driveSprocketCenter" | "idlerSprocketCenter" | "chainSpacingMm">,
  arcSegments = 96,
): EscalatorSprocketTrackGeometry {
  finitePositive(definition.chainPitchMm, "Step-chain pitch");
  finitePositive(definition.chainSpacingMm, "Twin-chain spacing");
  if (!Number.isInteger(definition.sprocketToothCount) || definition.sprocketToothCount < 6 || definition.sprocketToothCount % 2 !== 0) throw new Error("Generated twin-run sprockets require an even tooth count of at least six.");
  if (!Number.isInteger(arcSegments) || arcSegments < 12 || arcSegments > 512) throw new Error("Sprocket arc segments must be between 12 and 512.");
  const drive = definition.driveSprocketCenter;
  const idler = definition.idlerSprocketCenter;
  for (const center of [drive, idler]) if (![center.x, center.y, center.z].every(Number.isFinite)) throw new Error("Sprocket centers must have finite coordinates.");
  if (Math.abs(drive.y - idler.y) > 1e-7) throw new Error("Drive and idler sprockets must share one chain plane.");
  const radius = definition.chainPitchMm / (2 * Math.sin(Math.PI / definition.sprocketToothCount));
  const axis = unit3(idler.x - drive.x, idler.z - drive.z);
  const centerDistance = Math.hypot(idler.x - drive.x, idler.z - drive.z);
  if (centerDistance <= radius * 2 + 1e-7) throw new Error("Drive and idler sprocket pitch circles must not overlap.");
  const normal = { x: -axis.z, z: axis.x };
  const point = (center: Vector3Mm, sign: number): Vector3Mm => ({
    x: center.x + normal.x * radius * sign,
    y: center.y,
    z: center.z + normal.z * radius * sign,
  });
  const driveUpper = point(drive, 1);
  const idlerUpper = point(idler, 1);
  const idlerLower = point(idler, -1);
  const driveLower = point(drive, -1);
  const upperAngle = Math.atan2(normal.z, normal.x);
  const lowerAngle = upperAngle - Math.PI;
  const arc = (center: Vector3Mm, startAngle: number): Vector3Mm[] =>
    Array.from({ length: arcSegments + 1 }, (_, index) => {
      const angle = startAngle - Math.PI * index / arcSegments;
      return { x: center.x + Math.cos(angle) * radius, y: center.y, z: center.z + Math.sin(angle) * radius };
    });
  const idlerArc = arc(idler, upperAngle);
  const driveArc = arc(drive, lowerAngle);
  const toothPitchPoints = (center:Vector3Mm,phase:number):Vector3Mm[] => Array.from({length:definition.sprocketToothCount},(_,index)=>{
    const angle=phase-index*Math.PI*2/definition.sprocketToothCount;
    return {x:center.x+Math.cos(angle)*radius,y:center.y,z:center.z+Math.sin(angle)*radius};
  });
  idlerArc[0] = idlerUpper;
  idlerArc[idlerArc.length - 1] = idlerLower;
  driveArc[0] = driveLower;
  driveArc[driveArc.length - 1] = driveUpper;
  const smoothRailPath:Vector3Mm[]=[driveUpper,idlerUpper,...idlerArc.slice(1),driveLower,...driveArc.slice(1)];
  const idlerPitchHalf=Array.from({length:definition.sprocketToothCount/2+1},(_,index)=>{
    const angle=upperAngle-index*Math.PI*2/definition.sprocketToothCount;
    return {x:idler.x+Math.cos(angle)*radius,y:idler.y,z:idler.z+Math.sin(angle)*radius};
  });
  const drivePitchHalf=Array.from({length:definition.sprocketToothCount/2+1},(_,index)=>{
    const angle=lowerAngle-index*Math.PI*2/definition.sprocketToothCount;
    return {x:drive.x+Math.cos(angle)*radius,y:drive.y,z:drive.z+Math.sin(angle)*radius};
  });
  // Chain rollers occupy discrete sprocket pitch points. The polygonal chain
  // path therefore uses exact pitch chords; the rail remains smoothly sampled.
  const closedPath:Vector3Mm[]=[driveUpper,idlerUpper,...idlerPitchHalf.slice(1),driveLower,...drivePitchHalf.slice(1)];
  closedPath[closedPath.length-1]={...closedPath[0]};
  return {
    closedPath,
    driveSprocketRadiusMm: radius,
    idlerSprocketRadiusMm: radius,
    forwardRunCenterline: [driveUpper, idlerUpper],
    returnRunCenterline: [idlerLower, driveLower],
    driveSprocketArc: driveArc,
    idlerSprocketArc: idlerArc,
    driveSprocketToothPitchPoints: toothPitchPoints(drive,lowerAngle),
    idlerSprocketToothPitchPoints: toothPitchPoints(idler,upperAngle),
    guideRailCenterlines: {
      left: smoothRailPath.map(point => ({ ...point, y: point.y - definition.chainSpacingMm / 2 })),
      right: smoothRailPath.map(point => ({ ...point, y: point.y + definition.chainSpacingMm / 2 })),
    },
    // Segment indexes use the same 1-based endpoint convention as cumulative
    // polyline sampling: idler wrap follows the upper run; drive wrap follows the lower run.
    pitchArcSegments: [
      { sprocket: "idler", startSegmentIndex: 2, segmentCount: definition.sprocketToothCount / 2, center: idler, radiusMm: radius, startAngleRad: upperAngle, direction: -1, toothCount: definition.sprocketToothCount },
      { sprocket: "drive", startSegmentIndex: 3 + definition.sprocketToothCount / 2, segmentCount: definition.sprocketToothCount / 2, center: drive, radiusMm: radius, startAngleRad: lowerAngle, direction: -1, toothCount: definition.sprocketToothCount },
    ],
  };
}

function unit3(x: number, z: number): { x: number; z: number } {
  const length = Math.hypot(x, z);
  if (!Number.isFinite(length) || length <= 1e-9) throw new Error("Drive and idler sprocket centers must be distinct.");
  return { x: x / length, z: z / length };
}

export function solveEscalatorChainPose(definition: EscalatorTrackDefinition, chainTravelMm: number): EscalatorChainPose {
  if (!Number.isFinite(chainTravelMm)) throw new Error("Chain travel must be finite.");
  finitePositive(definition.chainPitchMm, "Step-chain pitch");
  finitePositive(definition.chainSpacingMm, "Twin-chain spacing");
  finitePositive(definition.rollerAxleOffsetMm, "Step roller axle offset");
  if (definition.rollerDiameterMm !== undefined) finitePositive(definition.rollerDiameterMm, "Step roller diameter");
  if (definition.rollerWidthMm !== undefined) finitePositive(definition.rollerWidthMm, "Step roller width");
  if (definition.rollerRailClearanceMm !== undefined && (!Number.isFinite(definition.rollerRailClearanceMm) || definition.rollerRailClearanceMm < 0)) throw new Error("Roller-to-rail clearance must be finite and non-negative.");
  if (definition.rollerRailClearanceMm !== undefined && definition.rollerDiameterMm === undefined) throw new Error("A roller diameter is required to validate roller-to-rail clearance.");
  if (definition.sprocketToothPocketWidthMm !== undefined) finitePositive(definition.sprocketToothPocketWidthMm, "Sprocket tooth pocket width");
  if (definition.sprocketToothPocketWidthMm !== undefined && definition.rollerDiameterMm === undefined) throw new Error("A roller diameter is required to validate sprocket tooth-pocket clearance.");
  if (definition.sprocketToothPocketWidthMm !== undefined && definition.sprocketToothPocketWidthMm <= (definition.rollerDiameterMm as number)) throw new Error("Sprocket tooth-pocket width must exceed the roller diameter.");
  if (definition.guideRailProfileMm) {
    const profile=definition.guideRailProfileMm;
    for (const [label,value] of Object.entries(profile)) finitePositive(value, `Guide rail ${label}`);
    if (profile.webWidthMm >= profile.baseWidthMm || profile.baseThicknessMm >= profile.webHeightMm) throw new Error("Guide rail T-profile dimensions are inconsistent.");
  }
  for (const center of [definition.driveSprocketCenter, definition.idlerSprocketCenter]) if (![center.x, center.y, center.z].every(Number.isFinite)) throw new Error("Sprocket centers must have finite coordinates.");
  if (!Number.isInteger(definition.sprocketToothCount) || definition.sprocketToothCount < 6) throw new Error("Sprocket tooth count must be an integer of at least six.");
  const sprocketTrackGeometry = definition.generateFromSprocketCenters ? buildEscalatorSprocketTrackGeometry(definition) : undefined;
  const path = sprocketTrackGeometry?.closedPath ?? definition.closedPath;
  if (path.length < 4) throw new Error("A closed step-chain path requires at least three distinct points and a closing point.");
  if (distance3(path[0], path[path.length - 1]) > 1e-6) throw new Error("Step-chain path must be explicitly closed.");
  const cumulative = [0];
  for (let index = 1; index < path.length; index++) {
    const length = distance3(path[index - 1], path[index]);
    if (length <= 1e-6) throw new Error("Step-chain path contains a zero-length segment.");
    cumulative.push(cumulative[index - 1] + length);
  }
  const pathLengthMm = cumulative[cumulative.length - 1];
  const linkCount = Math.round(pathLengthMm / definition.chainPitchMm);
  if (linkCount < 3 || Math.abs(linkCount * definition.chainPitchMm - pathLengthMm) > Math.max(0.5, definition.chainPitchMm * 0.01)) {
    throw new Error("Closed path length must be an integer number of chain pitches within 1% tolerance.");
  }
  const driveSprocketRadiusMm = definition.chainPitchMm / (2 * Math.sin(Math.PI / definition.sprocketToothCount));
  const idlerSprocketRadiusMm = driveSprocketRadiusMm;
  const phase = definition.initialChainPhaseMm || 0;
  const linkPositions = Array.from({ length: linkCount }, (_, index) =>
    sampleChainPitchPath(path, phase + chainTravelMm + index * definition.chainPitchMm, cumulative, pathLengthMm, sprocketTrackGeometry?.pitchArcSegments));
  const offsetY = (point: Vector3Mm, offset: number): Vector3Mm => ({ ...point, y: point.y + offset });
  const leftChainLinkPositions = linkPositions.map(point => offsetY(point, -definition.chainSpacingMm / 2));
  const rightChainLinkPositions = linkPositions.map(point => offsetY(point, definition.chainSpacingMm / 2));
  const stepRollerPairs = linkPositions.map((_, index) => {
    const centerDistance = phase + chainTravelMm + index * definition.chainPitchMm;
    return {
      leading: sampleChainPitchPath(path, centerDistance + definition.rollerAxleOffsetMm / 2, cumulative, pathLengthMm, sprocketTrackGeometry?.pitchArcSegments),
      trailing: sampleChainPitchPath(path, centerDistance - definition.rollerAxleOffsetMm / 2, cumulative, pathLengthMm, sprocketTrackGeometry?.pitchArcSegments),
    };
  });
  const rollerEnvelopeCenters = definition.rollerDiameterMm === undefined || definition.rollerWidthMm === undefined ? undefined : stepRollerPairs.flatMap(pair =>
    [pair.leading, pair.trailing].flatMap(point => [
      { ...point, y: point.y - definition.chainSpacingMm / 2 },
      { ...point, y: point.y + definition.chainSpacingMm / 2 },
    ]),
  );
  if (!Number.isFinite(phase) || !Number.isFinite(definition.driveSprocketPhaseOffsetRad ?? 0) || !Number.isFinite(definition.idlerSprocketPhaseOffsetRad ?? 0)) throw new Error("Chain and sprocket phase offsets must be finite.");
  const toothPitchAngle = Math.PI * 2 / definition.sprocketToothCount;
  const phaseTravelInPitches = (phase + chainTravelMm) / definition.chainPitchMm;
  const driveSprocketRotationRad = -phaseTravelInPitches * toothPitchAngle + (definition.driveSprocketPhaseOffsetRad ?? 0);
  const idlerSprocketRotationRad = -phaseTravelInPitches * toothPitchAngle + (definition.idlerSprocketPhaseOffsetRad ?? 0);
  const rotateToothPoints = (points: Vector3Mm[], center: Vector3Mm, angle: number): Vector3Mm[] =>
    points.map(point => {
      const x = point.x - center.x, z = point.z - center.z;
      return { x: center.x + x * Math.cos(angle) - z * Math.sin(angle), y: point.y, z: center.z + x * Math.sin(angle) + z * Math.cos(angle) };
    });
  const generated = sprocketTrackGeometry;
  const axis = unit3(definition.idlerSprocketCenter.x - definition.driveSprocketCenter.x, definition.idlerSprocketCenter.z - definition.driveSprocketCenter.z);
  const upperAngle = Math.atan2(axis.x, -axis.z);
  const fallbackToothPoints = (center: Vector3Mm, startAngle: number): Vector3Mm[] =>
    Array.from({ length: definition.sprocketToothCount }, (_, index) => {
      const angle = startAngle - index * Math.PI * 2 / definition.sprocketToothCount;
      return { x: center.x + Math.cos(angle) * driveSprocketRadiusMm, y: center.y, z: center.z + Math.sin(angle) * driveSprocketRadiusMm };
    });
  const driveBaseTeeth = generated?.driveSprocketToothPitchPoints ?? fallbackToothPoints(definition.driveSprocketCenter, upperAngle - Math.PI);
  const idlerBaseTeeth = generated?.idlerSprocketToothPitchPoints ?? fallbackToothPoints(definition.idlerSprocketCenter, upperAngle);
  const driveSprocketToothPositions = rotateToothPoints(driveBaseTeeth, definition.driveSprocketCenter, driveSprocketRotationRad);
  const idlerSprocketToothPositions = rotateToothPoints(idlerBaseTeeth, definition.idlerSprocketCenter, idlerSprocketRotationRad);
  const wrappedAngle = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));
  const measureEngagement = (center: Vector3Mm, teeth: Vector3Mm[]): { engagedRollerCount: number; maxAngularPhaseErrorRad: number; maxRadialPitchDeviationMm: number; maxTangentialPhaseOffsetMm: number; remainingSideClearanceMm?: number; contactState: "unverified" | "pocket-clearance-only" | "nominal-flank-contact" | "phase-interference" } => {
    const pitchRadius = driveSprocketRadiusMm;
    const angularPitch = Math.PI * 2 / definition.sprocketToothCount;
    const arcRollers = linkPositions.filter(point => {
      const radial = Math.hypot(point.x - center.x, point.z - center.z);
      return radial <= pitchRadius + 1e-5 && radial >= pitchRadius * Math.cos(angularPitch / 2) - 1e-5;
    });
    let maxAngularPhaseErrorRad = 0, maxRadialPitchDeviationMm = 0;
    for (const roller of arcRollers) {
      const angle = Math.atan2(roller.z - center.z, roller.x - center.x);
      const nearestError = teeth.reduce((best, tooth) => {
        const toothAngle = Math.atan2(tooth.z - center.z, tooth.x - center.x);
        return Math.min(best, Math.abs(wrappedAngle(angle - toothAngle)));
      }, Math.PI);
      maxAngularPhaseErrorRad = Math.max(maxAngularPhaseErrorRad, nearestError);
      maxRadialPitchDeviationMm = Math.max(maxRadialPitchDeviationMm, Math.abs(pitchRadius - Math.hypot(roller.x - center.x, roller.z - center.z)));
    }
    const maxTangentialPhaseOffsetMm = pitchRadius * Math.sin(maxAngularPhaseErrorRad);
    return { engagedRollerCount: arcRollers.length, maxAngularPhaseErrorRad, maxRadialPitchDeviationMm, maxTangentialPhaseOffsetMm, contactState: "unverified" };
  };
  const driveEngagement = measureEngagement(definition.driveSprocketCenter, driveSprocketToothPositions);
  const idlerEngagement = measureEngagement(definition.idlerSprocketCenter, idlerSprocketToothPositions);
  const toothPocketClearanceMm = definition.sprocketToothPocketWidthMm === undefined || definition.rollerDiameterMm === undefined ? undefined : (definition.sprocketToothPocketWidthMm - definition.rollerDiameterMm) / 2;
  const phaseToleranceRad = toothPocketClearanceMm === undefined ? undefined : Math.asin(Math.min(1, toothPocketClearanceMm / driveSprocketRadiusMm));
  const engagementContactState = (engagement: typeof driveEngagement): "unverified" | "pocket-clearance-only" | "nominal-flank-contact" | "phase-interference" => {
    if (toothPocketClearanceMm === undefined) return "unverified";
    if (engagement.maxTangentialPhaseOffsetMm > toothPocketClearanceMm + 1e-8) return "phase-interference";
    return "pocket-clearance-only";
  };
  const driveContactState = engagementContactState(driveEngagement);
  const idlerContactState = engagementContactState(idlerEngagement);
  driveEngagement.remainingSideClearanceMm = toothPocketClearanceMm === undefined ? undefined : toothPocketClearanceMm - driveEngagement.maxTangentialPhaseOffsetMm;
  driveEngagement.contactState = driveContactState;
  idlerEngagement.remainingSideClearanceMm = toothPocketClearanceMm === undefined ? undefined : toothPocketClearanceMm - idlerEngagement.maxTangentialPhaseOffsetMm;
  idlerEngagement.contactState = idlerContactState;
  return {
    pathLengthMm, linkCount, chainTravelMm, driveSprocketRadiusMm, idlerSprocketRadiusMm,
    driveSprocketAngleRad: Math.abs(driveSprocketRotationRad),
    driveSprocketRotationRad, idlerSprocketRotationRad,
    driveSprocketToothPositions, idlerSprocketToothPositions,
    rollerRailContact: definition.rollerRailClearanceMm === undefined
      ? { status: "not-configured" }
      : { status: definition.rollerRailClearanceMm <= 1e-8 ? "nominal-contact" : "clearance", nominalGapMm: definition.rollerRailClearanceMm },
    sprocketEngagement: {
      drive: driveEngagement, idler: idlerEngagement, phaseToleranceRad,
      phaseAligned: phaseToleranceRad === undefined ? undefined :
        driveEngagement.maxAngularPhaseErrorRad <= phaseToleranceRad + 1e-8 && idlerEngagement.maxAngularPhaseErrorRad <= phaseToleranceRad + 1e-8,
      toothPocketClearanceMm,
    },
    linkPositions, leftChainLinkPositions, rightChainLinkPositions, stepRollerPairs,
    rollerEnvelopeCenters, rollerDiameterMm: definition.rollerDiameterMm, rollerWidthMm: definition.rollerWidthMm, sprocketTrackGeometry,
    manufacturerProfileId: definition.manufacturerProfileId,
    manufacturerStepDistanceMm: definition.manufacturerStepDistanceMm,
    manufacturerLinksPerStepPitch: definition.manufacturerLinksPerStepPitch,
    manufacturerAttachmentType: definition.manufacturerAttachmentType,
  };
}


/**
 * Builds a bounded full-travel sweep. Geometry consumers must rebuild the
 * rope path at every returned pose; translating a previously sampled rope
 * polyline does not preserve moving-pulley tangent contacts.
 */
export function sampleElevatorTractionSweep(
  definition: ElevatorTractionDefinition,
  maximumCarTravelStepMm = 50,
  maximumSamples = 1000,
): ElevatorTractionPose[] {
  validateElevatorTractionDefinition(definition);
  if (!Number.isFinite(maximumCarTravelStepMm) || maximumCarTravelStepMm <= 0) {
    throw new Error("Maximum elevator travel sample step must be finite and positive.");
  }
  if (!Number.isInteger(maximumSamples) || maximumSamples < 2) {
    throw new Error("Elevator travel sweep requires at least two permitted samples.");
  }
  const span = definition.carTravelMaxZMm - definition.carTravelMinZMm;
  const intervals = Math.max(1, Math.ceil(span / maximumCarTravelStepMm));
  const sampleCount = intervals + 1;
  if (sampleCount > maximumSamples) {
    throw new Error("Elevator travel sweep exceeds the configured sample budget; increase the step or sample budget explicitly.");
  }
  const reevingFactor = definition.reeving === "1:1" ? 1 : 2;
  return Array.from({ length: sampleCount }, (_, index) => {
    const carZMm = definition.carTravelMinZMm + span * index / intervals;
    const sheaveAngleRad = -(carZMm - definition.initialCarZMm) * reevingFactor / definition.sheavePitchRadiusMm;
    return solveElevatorTractionPose(definition, sheaveAngleRad);
  });
}
