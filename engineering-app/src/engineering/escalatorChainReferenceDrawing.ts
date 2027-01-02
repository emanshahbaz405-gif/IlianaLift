import type { EscalatorChainManufacturerProfile, EscalatorChainPose } from "./mechanismKinematics";

/**
 * A dimensioned, source-linked chain reference sheet.
 * It deliberately excludes sprocket teeth, roller width and plate fit geometry:
 * the cited public chain table does not supply a matching sprocket drawing.
 */
export function renderEscalatorChainReferenceDrawing(profile: EscalatorChainManufacturerProfile): string {
  const scale = 0.72;
  const pitch = profile.pitchMm * scale;
  const rollerRadius = profile.rollerDiameterMm * scale / 2;
  const startX = 120;
  const centerY = 250;
  const centers = Array.from({ length: profile.linksPerStepPitch + 1 }, (_, index) => startX + index * pitch);
  const rollers = centers.map((x, index) =>
    `<circle cx="${x}" cy="${centerY}" r="${rollerRadius}" fill="none" stroke="#173b58" stroke-width="2.2"/><circle cx="${x}" cy="${centerY}" r="5.15" fill="none" stroke="#173b58" stroke-width="1.5"/><text x="${x}" y="${centerY + 48}" text-anchor="middle" font-size="10" fill="#334e68">${index + 1}</text>`,
  ).join("");
  const endX = centers[centers.length - 1];
  const dimY = centerY + 82;
  const pinRadius = profile.pinDiameterMm * scale / 2;
  const sectionScale = 2.2;
  const plateHeight = profile.plateHeightMm * sectionScale;
  const plateThickness = profile.plateThicknessMm * sectionScale;
  const innerWidth = profile.innerPlateWidthMm * sectionScale;
  const sectionX = 650;
  const sectionY = 250;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="760" viewBox="0 0 1000 760">
    <rect width="1000" height="760" fill="#ffffff"/>
    <g font-family="Arial,sans-serif" fill="#173b58">
      <text x="42" y="42" font-size="20" font-weight="700">ILIANA LIFT · STEP CHAIN DIMENSION REFERENCE</text>
      <text x="42" y="70" font-size="13">${profile.manufacturer} · ${profile.designation} · ${profile.partNumber}</text>
      <text x="42" y="104" font-size="12" font-weight="700">SIDE VIEW · SIX PITCHES / ONE STEP INTERFACE</text>
      <path d="M${startX} ${centerY} H${endX}" stroke="#173b58" stroke-width="1.5" stroke-dasharray="5 4"/>
      ${rollers}
      <path d="M${startX} ${dimY} V${dimY + 10} M${endX} ${dimY} V${dimY + 10} M${startX} ${dimY + 6} H${endX}" stroke="#d06b35" stroke-width="1.4" fill="none"/>
      <path d="M${startX} ${dimY + 6} l8 -4 v8 z M${endX} ${dimY + 6} l-8 -4 v8 z" fill="#d06b35"/>
      <text x="${(startX + endX) / 2}" y="${dimY + 25}" text-anchor="middle" font-size="13" fill="#a94f25">6 × ${profile.pitchMm.toFixed(2)} = ${profile.stepDistanceMm.toFixed(2)} mm</text>
      <text x="42" y="410" font-size="12" font-weight="700">PUBLISHED DIMENSIONS</text>
      <text x="42" y="438" font-size="12">Pitch p: ${profile.pitchMm} mm · step distance Le: ${profile.stepDistanceMm} mm (${profile.linksPerStepPitch} pitches)</text>
      <text x="42" y="460" font-size="12">Roller outside diameter d1 max.: ${profile.rollerDiameterMm} mm · roller axial width: NOT PUBLISHED</text>
      <text x="42" y="482" font-size="12">Pin d2 max.: ${profile.pinDiameterMm} mm · pin length L max.: ${profile.pinLengthMaxMm} mm · Lc max.: ${profile.pinOverallLengthMaxMm} mm</text>
      <text x="42" y="504" font-size="12">Inner plate width b1: ${profile.innerPlateWidthMm} mm (not roller axial width)</text>
      <text x="42" y="526" font-size="12">Bush diameters as table labels: d3=${profile.bushDiameterD3Mm} mm · d4=${profile.bushDiameterD4Mm} mm</text>
      <text x="42" y="548" font-size="12">Bush length L1 max.: ${profile.bushLengthMaxMm} mm · no fit interpretation inferred</text>
      <text x="42" y="570" font-size="12">Plate height h2 max.: ${profile.plateHeightMm} mm · thickness t/T: ${profile.plateThicknessMm} mm</text>
      <text x="42" y="592" font-size="12">Qmin: ${profile.minimumBreakingLoadKN} kN · Q0: ${profile.averageBreakingLoadKN} kN</text>
      <text x="42" y="614" font-size="12">Mass per step: ${profile.massPerStepKg} kg · catalogue value only</text>
      <text x="${sectionX}" y="104" font-size="12" font-weight="700">END SECTION · SCHEMATIC · NOT TO SCALE</text>
      <rect x="${sectionX - innerWidth/2 - plateThickness}" y="${sectionY - plateHeight/2}" width="${plateThickness}" height="${plateHeight}" fill="#d9e3eb" stroke="#173b58" stroke-width="1.5"/>
      <rect x="${sectionX + innerWidth/2}" y="${sectionY - plateHeight/2}" width="${plateThickness}" height="${plateHeight}" fill="#d9e3eb" stroke="#173b58" stroke-width="1.5"/>
      <circle cx="${sectionX}" cy="${sectionY}" r="${pinRadius}" fill="#ffffff" stroke="#173b58" stroke-width="2"/>
      <path d="M${sectionX - innerWidth/2} ${sectionY + plateHeight/2 + 28} V${sectionY + plateHeight/2 + 38} M${sectionX + innerWidth/2} ${sectionY + plateHeight/2 + 28} V${sectionY + plateHeight/2 + 38} M${sectionX - innerWidth/2} ${sectionY + plateHeight/2 + 34} H${sectionX + innerWidth/2}" stroke="#d06b35" fill="none" stroke-width="1.3"/>
      <text x="${sectionX}" y="${sectionY + plateHeight/2 + 56}" text-anchor="middle" font-size="12" fill="#a94f25">b1 = ${profile.innerPlateWidthMm} mm</text>
      <text x="${sectionX + 70}" y="${sectionY - 5}" font-size="11">Pin Ø${profile.pinDiameterMm}</text>
      <text x="42" y="720" font-size="11" fill="#a33b2d" font-weight="700">REFERENCE ONLY · NOT FOR MANUFACTURE · NO SPROCKET TOOTH PROFILE OR ROLLER WIDTH IMPLIED</text>
    </g>
  </svg>`;
}


/**
 * Kinematic chain-loop view. Pitch points and pitch circles are shown only;
 * no sprocket tooth geometry, flank contact or manufacturer rail section is implied.
 */
export function renderEscalatorChainLoopDrawing(pose: EscalatorChainPose): string {
  const source = pose.sprocketTrackGeometry?.closedPath?.length
    ? pose.sprocketTrackGeometry.closedPath
    : pose.linkPositions;
  if (source.length < 3) throw new Error("Escalator chain-loop drawing requires at least three pitch points.");
  const minX = Math.min(...source.map(point => point.x));
  const maxX = Math.max(...source.map(point => point.x));
  const minZ = Math.min(...source.map(point => point.z));
  const maxZ = Math.max(...source.map(point => point.z));
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const scale = Math.min(680 / spanX, 380 / spanZ);
  const project = (point: {x:number;z:number}, rowOffset=0) => ({
    x: 110 + (point.x - minX) * scale,
    y: 465 - (point.z - minZ) * scale + rowOffset,
  });
  const closed = [...source];
  if (Math.hypot(closed[0].x-closed[closed.length-1].x,closed[0].z-closed[closed.length-1].z)>1e-6) closed.push(closed[0]);
  const pathFor = (offset:number) => closed.map(point => {
    const p = project(point,offset);
    return p.x.toFixed(2)+","+p.y.toFixed(2);
  }).join(" ");
  const links = pose.linkPositions.map(point => {
    const p = project(point);
    return `<circle cx="${p.x}" cy="${p.y}" r="3.1" fill="#d7b76b"/>`;
  }).join("");
  const sprockets = pose.sprocketTrackGeometry
    ? ([
        {name:"DRIVE",center:pose.sprocketTrackGeometry.driveSprocketArc.length?pose.sprocketTrackGeometry.driveSprocketArc[0]:undefined,radius:pose.driveSprocketRadiusMm},
        {name:"IDLER",center:pose.sprocketTrackGeometry.idlerSprocketArc.length?pose.sprocketTrackGeometry.idlerSprocketArc[0]:undefined,radius:pose.idlerSprocketRadiusMm},
      ]).map(item => {
        if (!item.center) return "";
        const center = item.name === "DRIVE"
          ? pose.sprocketTrackGeometry!.driveSprocketArc.reduce((best,p)=>Math.hypot(p.x-best.x,p.z-best.z)<1e-7?best:best, item.center)
          : item.center;
        const actualCenter = item.name === "DRIVE"
          ? pose.sprocketTrackGeometry!.driveSprocketArc.length
            ? {x: pose.sprocketTrackGeometry!.driveSprocketArc.reduce((sum,p)=>sum+p.x,0)/pose.sprocketTrackGeometry!.driveSprocketArc.length, z: pose.sprocketTrackGeometry!.driveSprocketArc.reduce((sum,p)=>sum+p.z,0)/pose.sprocketTrackGeometry!.driveSprocketArc.length}
            : center
          : pose.sprocketTrackGeometry!.idlerSprocketArc.length
            ? {x: pose.sprocketTrackGeometry!.idlerSprocketArc.reduce((sum,p)=>sum+p.x,0)/pose.sprocketTrackGeometry!.idlerSprocketArc.length, z: pose.sprocketTrackGeometry!.idlerSprocketArc.reduce((sum,p)=>sum+p.z,0)/pose.sprocketTrackGeometry!.idlerSprocketArc.length}
            : center;
        const p = project(actualCenter);
        return `<circle cx="${p.x}" cy="${p.y}" r="${item.radius*scale}" fill="none" stroke="#e8d39b" stroke-width="1.5" stroke-dasharray="7 5"/><text x="${p.x}" y="${p.y- item.radius*scale - 10}" text-anchor="middle" fill="#e8d39b" font-size="12">${item.name} · PITCH CIRCLE ONLY</text>`;
      }).join("")
    : "";
  const forward = pose.sprocketTrackGeometry?.forwardRunCenterline || [];
  const returning = pose.sprocketTrackGeometry?.returnRunCenterline || [];
  const forwardLabel = forward.length ? project(forward[Math.floor(forward.length/2)]) : undefined;
  const returnLabel = returning.length ? project(returning[Math.floor(returning.length/2)]) : undefined;
  const spacing = pose.rightChainLinkPositions.length && pose.leftChainLinkPositions.length
    ? Math.abs(pose.rightChainLinkPositions[0].y - pose.leftChainLinkPositions[0].y)
    : undefined;
  const pitch = pose.pathLengthMm / pose.linkCount;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="760" viewBox="0 0 1000 760">
    <rect width="1000" height="760" fill="#101d2c"/>
    <defs><pattern id="grid-chain-loop" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#34475d" stroke-width=".7"/></pattern></defs>
    <rect width="1000" height="760" fill="url(#grid-chain-loop)"/>
    <g font-family="Arial,sans-serif">
      <text x="34" y="42" fill="#d7b76b" font-size="20" font-weight="700">ILIANA LIFT · ESCALATOR CHAIN LOOP / RETURN PATH</text>
      <text x="34" y="72" fill="#c6d3df" font-size="13">KINEMATIC PITCH-LINE VIEW · NOT A SPROCKET OR RAIL MANUFACTURING DRAWING</text>
      <polyline points="${pathFor(-4)}" fill="none" stroke="#6fa5c9" stroke-width="3" stroke-linejoin="round"/>
      <polyline points="${pathFor(4)}" fill="none" stroke="#d7b76b" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>
      ${links}
      ${sprockets}
      ${forwardLabel?`<text x="${forwardLabel.x}" y="${forwardLabel.y-18}" fill="#9bd2f0" font-size="12" text-anchor="middle">FORWARD RUN</text>`:""}
      ${returnLabel?`<text x="${returnLabel.x}" y="${returnLabel.y+24}" fill="#f1c96e" font-size="12" text-anchor="middle">RETURN RUN</text>`:""}
      <text x="34" y="625" fill="#e8d39b" font-size="13">Path length: ${pose.pathLengthMm.toFixed(2)} mm · pitch points: ${pose.linkCount} · pitch derived from path: ${pitch.toFixed(2)} mm</text>
      <text x="34" y="650" fill="#e8d39b" font-size="13">${spacing===undefined?"Twin-chain spacing: not present in pose":`Twin-chain centerline spacing: ${spacing.toFixed(2)} mm`}</text>
      <text x="34" y="683" fill="#c6d3df" font-size="12">Dashed circles, where shown, are configured pitch circles only; tooth count and tooth form are not source-verified.</text>
      <text x="34" y="710" fill="#c6d3df" font-size="12">Guide-rail paths are kinematic centerlines; actual rail section and roller contact geometry remain unverified.</text>
      <text x="34" y="742" fill="#e38b72" font-size="11" font-weight="700">REFERENCE ONLY · NOT FOR MANUFACTURE · NO EXACT TOOTH CONTACT CLAIM</text>
    </g>
  </svg>`;
}
