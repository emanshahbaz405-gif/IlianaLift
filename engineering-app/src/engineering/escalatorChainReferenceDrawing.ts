import type { EscalatorChainManufacturerProfile } from "./mechanismKinematics";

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
