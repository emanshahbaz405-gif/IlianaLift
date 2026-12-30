import { resolveElevatorEntranceSides, validateElevatorEntranceConfiguration, type ElevatorDoorOpening, type ElevatorEntranceSide, type LiftDesignInput } from "./liftDesignEngine";
import { MANUFACTURER_REFERENCE_CATALOG } from "./manufacturerReferenceCatalog";
import { buildHydronicMini80x5Geometry, validateHydraulicPipeRoute, type HydraulicJackGeometry, type HydraulicPipeRoute, type HydraulicPortReference } from "./hydraulicJackGeometry";
import { buildPulleyRopePathWithContacts } from "./pulleyRopeGeometry";
import type { ElevatorTractionPose } from "./mechanismKinematics";
import { buildDoorMechanismParts, buildCabinInteriorParts, type DoorCadEnvelope, type CabinCadEnvelope } from "./doorMechanismGeometry";

export type CadPartKind = "shaft" | "car" | "door" | "guide-rail" | "counterweight" | "buffer" | "machine-room" | "traction-machine" | "traction-sheave" | "rope-anchor" | "hydraulic-cylinder" | "hydraulic-ram" | "hydraulic-head" | "hydraulic-footplate" | "hydraulic-power-unit" | "hydraulic-support" | "maintenance-access" | "machine-extraction-path" | "machine-access-door" | "machine-vertical-access" | "machine-maintenance-platform" | "machine-vertical-extraction-path" | "machine-hoist" | "landing-door" | "door-leaf" | "door-track" | "door-hanger" | "door-shoe" | "door-operator" | "cabin-floor" | "cabin-wall-panel" | "cabin-mirror" | "cabin-handrail" | "cabin-ceiling" | "cabin-light";
export type CadPart = { id: string; kind: CadPartKind; manufacturerReferenceId?: string; sourceDocument?: string; sourceRevision?: string; name: string; x: number; y: number; z: number; width: number; depth: number; height: number; material: string; editable: boolean; anchorRole?: "car-moving" | "counterweight-moving" | "fixed-overhead"; attachmentPartId?: string; groupId?: string; groupIndex?: number; side?: ElevatorEntranceSide; doorOpening?: ElevatorDoorOpening; doorAssemblyId?: string; componentRole?: string; motionAxis?: "x" | "y"; motionDirection?: -1 | 1; motionRatio?: number; motionTravelMm?: number; motionFraction?: number; geometryStatus?: "layout-envelope-unverified" };
export type CadPath = { id: string; kind: "traction-rope"; ropeIndex: number; diameterMm: number; points: Array<{ x: number; y: number; z: number }>; material: "rope-specification-unverified"; centerOffsetMm?: number; startAnchorId?: string; endAnchorId?: string; startAnchorRole?: "car-moving" | "fixed-overhead"; endAnchorRole?: "counterweight-moving" | "fixed-overhead"; movingPulleyPartIds?: string[]; pulleyContactZones?: Array<{ bodyPartId: string; center: Vec3; radiusMm: number; clearanceMm: number; incomingTangentSegmentIndex: number; arcStartSegmentIndex: number; arcEndSegmentIndex: number; outgoingTangentSegmentIndex: number }> };
export type LiftCadModel = { schemaVersion: 1; units: "mm"; revision: number; parameters: LiftDesignInput; parts: CadPart[]; paths?: CadPath[]; ropeLayout?: { centerSpacingMm: number; minimumSurfaceGapMm: number; requiredFaceWidthMm: number; availableFaceWidthMm?: number; fitsSheaveFace?: boolean; spacingSource: "configured" | "provisional-diameter-derived" }; hydraulicJackGeometry?: HydraulicJackGeometry | null; hydraulicPipeRoutes?: HydraulicPipeRoute[]; hydraulicPortReferences?: HydraulicPortReference[]; bounds: { width: number; depth: number; height: number } };
export type CadAssemblyIssue = { severity: "error" | "warning"; partId: string; otherPartId?: string; category?: "shaft-boundary" | "part-interference" | "rope-interference" | "rope-crossing" | "hydraulic-pipe-interference" | "door-mechanism-interference"; message: string };

type Vec3 = { x:number; y:number; z:number };
const EPSILON = 1e-7;
function boxOverlap3d(a:CadPart,b:CadPart):boolean {
  return a.x < b.x+b.width-EPSILON && a.x+a.width > b.x+EPSILON && a.y < b.y+b.depth-EPSILON && a.y+a.depth > b.y+EPSILON && a.z < b.z+b.height-EPSILON && a.z+a.height > b.z+EPSILON;
}
function pointBoxDistanceSquared(p:Vec3,b:CadPart):number {
  const dx=Math.max(b.x-p.x,0,p.x-(b.x+b.width)),dy=Math.max(b.y-p.y,0,p.y-(b.y+b.depth)),dz=Math.max(b.z-p.z,0,p.z-(b.z+b.height));
  return dx*dx+dy*dy+dz*dz;
}
function segmentBoxClosest(a:Vec3,b:Vec3,box:CadPart):{distanceSquared:number;t:number} {
  const at=(t:number):Vec3=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
  let lo=0,hi=1;
  for(let i=0;i<48;i++){const m1=lo+(hi-lo)/3,m2=hi-(hi-lo)/3;if(pointBoxDistanceSquared(at(m1),box)<=pointBoxDistanceSquared(at(m2),box))hi=m2;else lo=m1;}
  const t=(lo+hi)/2,candidates=[{t:0,d:pointBoxDistanceSquared(a,box)},{t:1,d:pointBoxDistanceSquared(b,box)},{t,d:pointBoxDistanceSquared(at(t),box)}],best=candidates.reduce((x,y)=>y.d<x.d?y:x);
  return {distanceSquared:best.d,t:best.t};
}
function trimPolyline(points: Vec3[], trimFromStartMm: number, trimFromEndMm: number): Vec3[] {
  if (points.length < 2) return [];
  const lengths = points.slice(0, -1).map((point, index) => Math.hypot(
    points[index + 1].x - point.x, points[index + 1].y - point.y, points[index + 1].z - point.z,
  ));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const startDistance = Math.max(0, trimFromStartMm);
  const endDistance = Math.max(startDistance, total - Math.max(0, trimFromEndMm));
  if (endDistance - startDistance <= EPSILON) return [];
  const pointAt = (distance: number): Vec3 => {
    let remaining = Math.max(0, Math.min(total, distance));
    for (let index = 0; index < lengths.length; index++) {
      const length = lengths[index];
      if (remaining <= length + EPSILON || index === lengths.length - 1) {
        const t = length <= EPSILON ? 0 : Math.max(0, Math.min(1, remaining / length));
        const a = points[index], b = points[index + 1];
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
      }
      remaining -= length;
    }
    return { ...points[points.length - 1] };
  };
  const result = [pointAt(startDistance)];
  let cumulative = 0;
  for (let index = 1; index < points.length - 1; index++) {
    cumulative += lengths[index - 1];
    if (cumulative > startDistance + EPSILON && cumulative < endDistance - EPSILON) result.push({ ...points[index] });
  }
  result.push(pointAt(endDistance));
  return result;
}

function segmentDistanceSquared(p1:Vec3,q1:Vec3,p2:Vec3,q2:Vec3):number {
  const d1={x:q1.x-p1.x,y:q1.y-p1.y,z:q1.z-p1.z},d2={x:q2.x-p2.x,y:q2.y-p2.y,z:q2.z-p2.z},r={x:p1.x-p2.x,y:p1.y-p2.y,z:p1.z-p2.z},dot=(a:Vec3,b:Vec3)=>a.x*b.x+a.y*b.y+a.z*b.z;
  const aa=dot(d1,d1),ee=dot(d2,d2),ff=dot(d2,r);let u=0,v=0;
  if(aa<=EPSILON&&ee<=EPSILON)return dot(r,r);
  if(aa<=EPSILON)v=Math.max(0,Math.min(1,ff/ee));
  else {const cc=dot(d1,r);if(ee<=EPSILON)u=Math.max(0,Math.min(1,-cc/aa));else{const bb=dot(d1,d2),denom=aa*ee-bb*bb;if(Math.abs(denom)>EPSILON)u=Math.max(0,Math.min(1,(bb*ff-cc*ee)/denom));v=(bb*u+ff)/ee;if(v<0){v=0;u=Math.max(0,Math.min(1,-cc/aa));}else if(v>1){v=1;u=Math.max(0,Math.min(1,(bb-cc)/aa));}}}
  const delta={x:r.x+d1.x*u-d2.x*v,y:r.y+d1.y*u-d2.y*v,z:r.z+d1.z*u-d2.z*v};return dot(delta,delta);
}
function intentionalPartContact(a:CadPart,b:CadPart):boolean {
  const kinds=[a.kind,b.kind];
  const pairedHydraulicFootplate=(a.kind==="hydraulic-cylinder"&&b.kind==="hydraulic-footplate"&&b.attachmentPartId===a.id)||(b.kind==="hydraulic-cylinder"&&a.kind==="hydraulic-footplate"&&a.attachmentPartId===b.id);
  const pairedHydraulicRam=(a.kind==="hydraulic-cylinder"&&b.kind==="hydraulic-ram"&&b.attachmentPartId===a.id)||(b.kind==="hydraulic-cylinder"&&a.kind==="hydraulic-ram"&&a.attachmentPartId===b.id);
  const pairedHydraulicHead=(a.kind==="hydraulic-ram"&&b.kind==="hydraulic-head"&&b.attachmentPartId===a.id)||(b.kind==="hydraulic-ram"&&a.kind==="hydraulic-head"&&a.attachmentPartId===b.id);
  const pairedHydraulicSupport=(a.kind==="hydraulic-footplate"&&b.kind==="hydraulic-support"&&b.attachmentPartId===a.id)||(b.kind==="hydraulic-footplate"&&a.kind==="hydraulic-support"&&a.attachmentPartId===b.id);
  const intentionalBufferContact=(a.id==="buffer-car"&&b.kind==="car")||(b.id==="buffer-car"&&a.kind==="car")||(a.id==="buffer-counterweight"&&b.kind==="counterweight")||(b.id==="buffer-counterweight"&&a.kind==="counterweight");
  const alignedDoorPair=(a.kind==="door"&&b.kind==="landing-door"||b.kind==="door"&&a.kind==="landing-door")&&a.side===b.side;
  const doorAssemblyContact=Boolean(a.doorAssemblyId&&a.doorAssemblyId===b.doorAssemblyId);
  const doorCarEnvelopeContact=(a.kind==="car"&&b.kind.startsWith("door-"))||(b.kind==="car"&&a.kind.startsWith("door-"));
  const cabinAssemblyContact=(a.kind==="car"&&b.kind.startsWith("cabin-"))||(b.kind==="car"&&a.kind.startsWith("cabin-"))||(a.kind.startsWith("cabin-")&&b.kind.startsWith("cabin-")&&a.attachmentPartId===b.attachmentPartId);
  const doorCabinMountContact=
    (a.kind==="cabin-floor"&&(b.kind==="door"||b.kind==="door-leaf"||b.kind==="door-shoe"||(b.kind==="door-track"&&b.componentRole==="lower guide track")))||
    (b.kind==="cabin-floor"&&(a.kind==="door"||a.kind==="door-leaf"||a.kind==="door-shoe"||(a.kind==="door-track"&&a.componentRole==="lower guide track")))||
    (a.kind==="cabin-ceiling"&&(b.kind==="door-track"||b.kind==="door-hanger"))||
    (b.kind==="cabin-ceiling"&&(a.kind==="door-track"||a.kind==="door-hanger"));
  return intentionalBufferContact||alignedDoorPair||doorAssemblyContact||doorCarEnvelopeContact||cabinAssemblyContact||doorCabinMountContact||(kinds.includes("car")&&kinds.includes("door"))||(kinds.includes("traction-machine")&&kinds.includes("traction-sheave"))||(kinds.includes("car")&&kinds.includes("traction-sheave"))||(kinds.includes("counterweight")&&kinds.includes("traction-sheave"))||pairedHydraulicFootplate||pairedHydraulicRam||pairedHydraulicHead||pairedHydraulicSupport||(kinds.includes("rope-anchor")&&(kinds.includes("car")||kinds.includes("counterweight")));
}

export const LIFT_PART_LIBRARY: ReadonlyArray<{ kind: CadPartKind; nameFa: string; nameEn: string; material: string; descriptionFa: string; descriptionEn: string }> = [
  { kind: "shaft", nameFa: "پاکت چاه", nameEn: "Shaft envelope", material: "Architectural boundary", descriptionFa: "مرز هندسی چاه؛ نه دیوار اجرایی", descriptionEn: "Geometric shaft boundary; not a construction wall" },
  { kind: "car", nameFa: "کابین", nameEn: "Car envelope", material: "Configurable assembly", descriptionFa: "حجم پارامتریک کابین", descriptionEn: "Parametric car envelope" },
  { kind: "door", nameFa: "درب کابین", nameEn: "Car entrance", material: "Unspecified manufacturer", descriptionFa: "بازشوی ورودی در مرکز ضلع کابین", descriptionEn: "Centered entrance opening on car front" },
  { kind: "guide-rail", nameFa: "ریل‌های راهنما", nameEn: "Guide rail placeholders", material: "Not selected", descriptionFa: "موقعیت مفهومی؛ مقطع و براکت انتخاب نشده", descriptionEn: "Concept placement; section and brackets not selected" },
  { kind: "counterweight", nameFa: "وزنه تعادل", nameEn: "Counterweight envelope", material: "Not selected", descriptionFa: "پاکت حجمی اولیه با موقعیت قابل تغییر", descriptionEn: "Preliminary envelope with configurable placement" },
  { kind: "buffer", nameFa: "بافرها", nameEn: "Buffers", material: "Not selected", descriptionFa: "نمادهای حجمی در چاهک", descriptionEn: "Schematic volumes in pit" },
  { kind: "machine-room", nameFa: "موتورخانه", nameEn: "Machine room", material: "Architectural envelope", descriptionFa: "پاکت مفهومی موتورخانه کششی MR", descriptionEn: "Preliminary traction machine-room envelope" },
  { kind: "traction-sheave", nameFa: "فلکه کشش و هرزگرد", nameEn: "Traction sheaves", material: "Preliminary envelope", descriptionFa: "پاکت هندسی فلکه؛ پروفیل شیار و سازنده تأیید نشده", descriptionEn: "Sheave envelope; groove profile and manufacturer are unverified" },
  { kind: "rope-anchor", nameFa: "مهار انتهایی طناب", nameEn: "Rope termination anchor envelope", material: "Configurable envelope; hardware unverified", descriptionFa: "پاکت مهار فقط با ابعاد واردشده؛ گوه، سوکت، پیچ و ظرفیت مهار باید از نقشه سازنده تأیید شوند", descriptionEn: "Envelope only when dimensions are entered; wedge, socket, bolts and anchorage capacity require manufacturer evidence" },
  { kind: "traction-machine", nameFa: "ماشین کششی", nameEn: "Traction machine", material: "Manufacturer not selected", descriptionFa: "پاکت اولیه ماشین کششی؛ بدون تأیید سازنده", descriptionEn: "Preliminary traction machine envelope; manufacturer not selected" },
  { kind: "hydraulic-cylinder", nameFa: "جک و سیلندر هیدرولیک", nameEn: "Hydraulic jack stroke envelope", material: "Preliminary stroke envelope", descriptionFa: "پاکت کورس جک؛ هندسه واقعی سیلندر، مهار و تلرانس سازنده هنوز تأیید نشده", descriptionEn: "Stroke envelope only; cylinder construction, anchorage and manufacturer tolerances are unverified" },
  { kind: "hydraulic-footplate", nameFa: "صفحه زیر جک هیدرولیک", nameEn: "Hydraulic jack footplate", material: "Manufacturer dimensioned reference", descriptionFa: "ابعاد صفحه و الگوی سوراخ‌های مهار فقط در صورت وجود نقشه سازنده", descriptionEn: "Footplate and anchor-hole pattern only when manufacturer drawing data is available" },
  { kind: "hydraulic-power-unit", nameFa: "پاور یونیت هیدرولیک", nameEn: "Hydraulic power unit", material: "Manufacturer catalogue envelope", descriptionFa: "پاکت بیرونی مستند سازنده؛ فقط برای جانمایی مقدماتی و پس از تأیید نسخه سفارش", descriptionEn: "Documented manufacturer envelope for preliminary layout only; confirm the ordered revision" },
  { kind: "hydraulic-support", nameFa: "تکیه‌گاه سازه‌ای جک", nameEn: "Hydraulic jack structural support", material: "User-specified unverified support envelope", descriptionFa: "پاکت تکیه‌گاه زیر صفحه جک؛ ظرفیت سازه‌ای هنوز تأیید نشده", descriptionEn: "Support envelope below the jack footplate; structural capacity is not verified" },
  { kind: "maintenance-access", nameFa: "پاکت کار تعمیراتی", nameEn: "Maintenance work envelope", material: "User-specified unverified envelope", descriptionFa: "فضای کار پیرامون ماشین بر اساس ورودی پروژه؛ بدون تأیید استانداردی", descriptionEn: "Project-entered work envelope; not standards-approved" },
  { kind: "machine-extraction-path", nameFa: "مسیر دسترسی و خروج ماشین", nameEn: "Machine access and extraction path", material: "User-specified unverified envelope", descriptionFa: "مسیر افقی دسترسی/بیرون‌آوری؛ مسیر عمودی و تجهیزات حمل جداگانه بررسی شوند", descriptionEn: "Horizontal access/extraction envelope; vertical access and lifting equipment require separate review" },
  { kind: "machine-access-door", nameFa: "لنگه در دسترسی موتورخانه", nameEn: "Machine access door leaf", material: "User-specified door envelope", descriptionFa: "پاکت لنگه در با مختصات و وضعیت باز/بسته واردشده؛ جهت لولا و بازشو باید از نقشه تأیید شود", descriptionEn: "Entered door-leaf envelope and open state; hinge and swing must be verified from drawings" },
  { kind: "machine-vertical-access", nameFa: "پاکت مسیر دسترسی عمودی", nameEn: "Vertical access clearance envelope", material: "User-specified unverified envelope", descriptionFa: "پاکت آزاد مسیر نردبان/پله و دسترسی عمودی؛ خود نردبان و اتصالات هنوز مدل نشده‌اند", descriptionEn: "Clearance envelope for ladder/stair access; ladder geometry and fixings are not yet modelled" },
  { kind: "machine-maintenance-platform", nameFa: "سکوی تعمیراتی", nameEn: "Maintenance platform envelope", material: "User-specified unverified platform", descriptionFa: "پاکت هندسی سکو؛ باربری، گاردریل، پاخور و مهار سازه‌ای نیازمند مدرک هستند", descriptionEn: "Platform envelope; capacity, guardrails, toe boards and structural anchorage require evidence" },
  { kind: "machine-vertical-extraction-path", nameFa: "مسیر عمودی بیرون‌آوری ماشین", nameEn: "Vertical machine extraction path", material: "User-specified unverified envelope", descriptionFa: "پاکت آزاد جابه‌جایی عمودی ماشین تا دهانه خروج؛ مسیر واقعی و بازشو باید با نقشه تطبیق داده شوند", descriptionEn: "Clear vertical machine handling envelope to the removal opening; route and hatch require drawing verification" },
  { kind: "machine-hoist", nameFa: "تجهیز بالابری ماشین", nameEn: "Machine lifting equipment envelope", material: "User-specified unverified equipment", descriptionFa: "پاکت تجهیزات بالابری و ظرفیت نامی واردشده؛ گواهی، نقاط اتصال و بار مجاز باید تأیید شوند", descriptionEn: "Lifting equipment envelope and entered rated capacity; certification, attachments and WLL require verification" },
];

export function createLibraryPart(kind: CadPartKind, model: LiftCadModel, sequence: number): CadPart {
  if (kind === "counterweight" && model.parameters.drive !== "traction") {
    throw new Error("A counterweight is not part of the supported hydraulic lift configuration.");
  }
  if ((kind === "hydraulic-cylinder" || kind === "hydraulic-ram" || kind === "hydraulic-head" || kind === "hydraulic-footplate" || kind === "hydraulic-power-unit" || kind === "hydraulic-support") && model.parameters.drive !== "hydraulic") throw new Error("Hydraulic components require a hydraulic lift configuration.");
  const cylinderReference=MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===model.parameters.hydraulicCylinderCatalogId);
  const cylinderReferenceValue=(label:string)=>{const value=cylinderReference?.values.find(item=>item.label===label)?.value;return typeof value==="number"?value:undefined;};
  const powerUnitReference=MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===model.parameters.hydraulicPowerUnitCatalogId);
  const referenceValue=(label:string)=>{const value=powerUnitReference?.values.find(item=>item.label===label)?.value;return typeof value==="number"?value:undefined;};
  if(kind==="hydraulic-cylinder"&&(!model.parameters.hydraulicJackType||!(model.parameters.hydraulicCylinderBoreMm??cylinderReferenceValue("Cylinder outer diameter"))||!(model.parameters.hydraulicCylinderStrokeMm??(model.parameters.hydraulicJackType==="telescopic"?undefined:model.parameters.travelMm/(model.parameters.hydraulicRopingRatio??1)))))throw new Error("Select the hydraulic jack type, cylinder bore and stroke before adding its envelope.");
  if(kind==="rope-anchor"&&(!model.parameters.tractionRopeAnchorWidthMm||!model.parameters.tractionRopeAnchorDepthMm||!model.parameters.tractionRopeAnchorHeightMm))throw new Error("Enter all three rope-anchor envelope dimensions before adding its reference part.");
  if(kind==="hydraulic-footplate"&&(!cylinderReference||!cylinderReferenceValue("Cylinder dimension A")||!cylinderReferenceValue("Cylinder dimension B")||!cylinderReferenceValue("Foot plate thickness")))throw new Error("Select a manufacturer-dimensioned hydraulic jack before adding its footplate.");
  if(kind==="hydraulic-power-unit"&&(!powerUnitReference||!referenceValue("Length")||!referenceValue("Width")||!referenceValue("Height")||model.parameters.hydraulicPowerUnitXmm===undefined||model.parameters.hydraulicPowerUnitYmm===undefined))throw new Error("Select a documented hydraulic power unit and enter its X/Y installation position before adding its envelope.");
  const shaft = model.parts.find(p => p.kind === "shaft")!;
  const car = model.parts.find(p => p.kind === "car")!;
  const common = { id: `${kind}-${sequence}`, kind, material: "user-configured", editable: true };
  const presets: Record<CadPartKind, Omit<CadPart, "id" | "kind" | "material" | "editable">> = {
    shaft: { name: "Auxiliary shaft envelope", x: 0, y: 0, z: 0, width: shaft.width, depth: shaft.depth, height: shaft.height },
    car: { name: "Additional car envelope", x: car.x, y: car.y, z: car.z, width: car.width, depth: car.depth, height: car.height },
    door: { name: "Additional entrance", x: car.x + (car.width - 800) / 2, y: car.y + car.depth - 35, z: car.z, width: 800, depth: 35, height: 2100 },
    "landing-door": { name: "Additional landing entrance envelope", x: (shaft.width - 800) / 2, y: shaft.depth - 35, z: 0, width: 800, depth: 35, height: 2100, side: "front", doorOpening: model.parameters.doorOpening ?? "side" },
    "guide-rail": { name: "Additional guide rail", x: car.x - 90, y: car.y + 45, z: 0, width: 70, depth: 50, height: model.parameters.travelMm },
    counterweight: { name: "Additional counterweight", x: shaft.width - 180, y: car.y, z: car.z, width: 140, depth: 420, height: 1900 },
    buffer: { name: "Additional buffer", x: car.x + car.width / 2 - 100, y: car.y + car.depth / 2 - 100, z: -model.parameters.pitMm, width: 200, depth: 200, height: 300 },
    "machine-room": { name: "Additional machine room", x: 0, y: 0, z: model.parameters.travelMm + model.parameters.overheadMm, width: model.parameters.machineRoomWidthMm || shaft.width, depth: model.parameters.machineRoomDepthMm || shaft.depth, height: model.parameters.machineRoomHeightMm || 2200 },
    "traction-sheave": { name: "Additional traction sheave", x: model.parameters.tractionMachineXmm ?? 100, y: model.parameters.tractionMachineYmm ?? 100, z: model.parameters.travelMm + model.parameters.overheadMm - 250, width: model.parameters.tractionSheaveDiameterMm || 400, depth: model.parameters.tractionSheaveDiameterMm || 400, height: 100 },
    "traction-machine": { name: "Additional traction machine", x: model.parameters.tractionMachineXmm ?? 100, y: model.parameters.tractionMachineYmm ?? 100, z: model.parameters.travelMm + model.parameters.overheadMm - (model.parameters.tractionMachineHeightMm || 500), width: model.parameters.tractionMachineWidthMm || 600, depth: model.parameters.tractionMachineDepthMm || 700, height: model.parameters.tractionMachineHeightMm || 500 },
    "rope-anchor": { name: "Additional rope termination anchor envelope", x: car.x + car.width/2 - (model.parameters.tractionRopeAnchorWidthMm ?? 1)/2, y: car.y + car.depth/2 - (model.parameters.tractionRopeAnchorDepthMm ?? 1)/2, z: car.z + car.height - (model.parameters.tractionRopeAnchorHeightMm ?? 1), width: model.parameters.tractionRopeAnchorWidthMm ?? 1, depth: model.parameters.tractionRopeAnchorDepthMm ?? 1, height: model.parameters.tractionRopeAnchorHeightMm ?? 1 },
    "hydraulic-cylinder": { name: "Additional hydraulic jack envelope", x: (model.parameters.hydraulicCylinderXmm ?? (model.parameters.hydraulicCylinderPlacement==="center"?shaft.width/2:0))-(model.parameters.hydraulicCylinderBoreMm??100)/2, y: (model.parameters.hydraulicCylinderYmm ?? (model.parameters.hydraulicCylinderPlacement==="center"?shaft.depth/2:0))-(model.parameters.hydraulicCylinderBoreMm??100)/2, z: -model.parameters.pitMm, width: model.parameters.hydraulicCylinderBoreMm ?? cylinderReferenceValue("Cylinder outer diameter") ?? 100, depth: model.parameters.hydraulicCylinderBoreMm ?? cylinderReferenceValue("Cylinder outer diameter") ?? 100, height: model.parameters.hydraulicCylinderStrokeMm ?? model.parameters.travelMm*(model.parameters.hydraulicRopingRatio ?? 1), },
    "hydraulic-ram": { name: "Additional hydraulic ram envelope · unverified profile", x: (model.parameters.hydraulicCylinderXmm ?? shaft.width/2)-(model.parameters.hydraulicCylinderBoreMm??100)/2, y: (model.parameters.hydraulicCylinderYmm ?? shaft.depth/2)-(model.parameters.hydraulicCylinderBoreMm??100)/2, z: -model.parameters.pitMm, width: model.parameters.hydraulicCylinderBoreMm ?? 100, depth: model.parameters.hydraulicCylinderBoreMm ?? 100, height: model.parameters.hydraulicCylinderStrokeMm ?? model.parameters.travelMm },
    "hydraulic-head": { name: "Additional hydraulic ram head envelope · unverified profile", x: (model.parameters.hydraulicCylinderXmm ?? shaft.width/2)-(model.parameters.hydraulicCylinderBoreMm??100)/2, y: (model.parameters.hydraulicCylinderYmm ?? shaft.depth/2)-(model.parameters.hydraulicCylinderBoreMm??100)/2, z: -model.parameters.pitMm, width: model.parameters.hydraulicCylinderBoreMm ?? 100, depth: model.parameters.hydraulicCylinderBoreMm ?? 100, height: 50 },
    "hydraulic-footplate": { name: "Additional hydraulic jack footplate", x: (model.parameters.hydraulicCylinderXmm ?? shaft.width/2)-(cylinderReferenceValue("Cylinder dimension A")??300)/2, y: (model.parameters.hydraulicCylinderYmm ?? shaft.depth/2)-(cylinderReferenceValue("Cylinder dimension B")??160)/2, z: -model.parameters.pitMm-(cylinderReferenceValue("Foot plate thickness")??20), width: cylinderReferenceValue("Cylinder dimension A")??300, depth: cylinderReferenceValue("Cylinder dimension B")??160, height: cylinderReferenceValue("Foot plate thickness")??20 },
    "hydraulic-power-unit": { name: "Additional hydraulic power unit envelope", x: model.parameters.hydraulicPowerUnitXmm ?? 0, y: model.parameters.hydraulicPowerUnitYmm ?? 0, z: 0, width: referenceValue("Length") ?? 0, depth: referenceValue("Width") ?? 0, height: referenceValue("Height") ?? 0 },
    "hydraulic-support": { name: "Additional hydraulic jack support envelope", x: model.parameters.hydraulicCylinderXmm ?? shaft.width/2, y: model.parameters.hydraulicCylinderYmm ?? shaft.depth/2, z: -model.parameters.pitMm-(model.parameters.hydraulicJackSupportThicknessMm??0), width: model.parameters.hydraulicJackSupportWidthMm??0, depth: model.parameters.hydraulicJackSupportDepthMm??0, height: model.parameters.hydraulicJackSupportThicknessMm??0 },
    "maintenance-access": { name: "Additional maintenance work envelope", x: car.x, y: car.y, z: car.z, width: car.width, depth: car.depth, height: car.height },
    "machine-extraction-path": { name: "Additional machine extraction path", x: 0, y: 0, z: car.z, width: 100, depth: 100, height: car.height },
    "machine-access-door": { name: "Additional machine access door leaf", x: 0, y: 0, z: 0, width: model.parameters.machineAccessDoorWidthMm??0, depth: model.parameters.machineAccessDoorThicknessMm??0, height: model.parameters.machineAccessDoorHeightMm??0 },
    "machine-vertical-access": { name: "Additional vertical access envelope", x: model.parameters.machineVerticalAccessXmm??0, y: model.parameters.machineVerticalAccessYmm??0, z: model.parameters.machineVerticalAccessZmm??0, width: model.parameters.machineVerticalAccessWidthMm??0, depth: model.parameters.machineVerticalAccessDepthMm??0, height: model.parameters.machineVerticalAccessHeightMm??0 },
    "machine-maintenance-platform": { name: "Additional maintenance platform", x: model.parameters.machineMaintenancePlatformXmm??0, y: model.parameters.machineMaintenancePlatformYmm??0, z: model.parameters.machineMaintenancePlatformZmm??0, width: model.parameters.machineMaintenancePlatformWidthMm??0, depth: model.parameters.machineMaintenancePlatformDepthMm??0, height: model.parameters.machineMaintenancePlatformThicknessMm??0 },
    "machine-vertical-extraction-path": { name: "Additional vertical extraction path", x: model.parameters.machineVerticalExtractionXmm??0, y: model.parameters.machineVerticalExtractionYmm??0, z: model.parameters.machineVerticalExtractionZmm??0, width: model.parameters.machineVerticalExtractionWidthMm??0, depth: model.parameters.machineVerticalExtractionDepthMm??0, height: model.parameters.machineVerticalExtractionHeightMm??0 },
    "machine-hoist": { name: "Additional machine hoist envelope", x: model.parameters.machineHoistXmm??0, y: model.parameters.machineHoistYmm??0, z: model.parameters.machineHoistZmm??0, width: model.parameters.machineHoistWidthMm??0, depth: model.parameters.machineHoistDepthMm??0, height: model.parameters.machineHoistHeightMm??0 },
    "door-leaf": { name: "Additional door leaf envelope", x: car.x, y: car.y + car.depth - 35, z: car.z, width: model.parameters.doorWidthMm, depth: model.parameters.doorThicknessMm ?? 35, height: model.parameters.doorHeightMm ?? 2100 },
    "door-track": { name: "Additional door track envelope", x: car.x, y: car.y + car.depth - 35, z: car.z + car.height - (model.parameters.doorThicknessMm ?? 35), width: model.parameters.doorWidthMm, depth: model.parameters.doorThicknessMm ?? 35, height: model.parameters.doorThicknessMm ?? 35 },
    "door-hanger": { name: "Additional door hanger envelope", x: car.x + car.width/2, y: car.y + car.depth - 35, z: car.z + car.height - 70, width: 35, depth: 35, height: 35 },
    "door-shoe": { name: "Additional door guide shoe envelope", x: car.x + car.width/2, y: car.y + car.depth - 35, z: car.z, width: 35, depth: 35, height: 35 },
    "door-operator": { name: "Additional door operator envelope", x: car.x + car.width/2 - 35, y: car.y + car.depth - 35, z: car.z + car.height, width: 70, depth: 35, height: 35 },
    "cabin-floor": { name: "Additional cabin floor envelope", x: car.x, y: car.y, z: car.z, width: car.width, depth: car.depth, height: model.parameters.doorThicknessMm ?? 35 },
    "cabin-wall-panel": { name: "Additional cabin wall panel envelope", x: car.x, y: car.y, z: car.z, width: car.width, depth: model.parameters.doorThicknessMm ?? 35, height: car.height },
    "cabin-mirror": { name: "Additional cabin mirror envelope", x: car.x, y: car.y, z: car.z, width: car.width, depth: 5, height: car.height },
    "cabin-handrail": { name: "Additional cabin handrail envelope", x: car.x, y: car.y, z: car.z + car.height*0.72, width: car.width/2, depth: 25, height: 25 },
    "cabin-ceiling": { name: "Additional cabin ceiling envelope", x: car.x, y: car.y, z: car.z + car.height - (model.parameters.doorThicknessMm ?? 35), width: car.width, depth: car.depth, height: model.parameters.doorThicknessMm ?? 35 },
    "cabin-light": { name: "Additional cabin light envelope", x: car.x + car.width/4, y: car.y + car.depth/4, z: car.z + car.height - (model.parameters.doorThicknessMm ?? 35), width: car.width/4, depth: car.depth/2, height: 5 },
  };
  return { ...common, ...presets[kind] };
}

export function editCadPart(model: LiftCadModel, partId: string, patch: Partial<Pick<CadPart, "name" | "x" | "y" | "z" | "width" | "depth" | "height" | "material">>): LiftCadModel {
  return { ...model, parts: model.parts.map(part => part.id === partId && part.editable ? { ...part, ...patch } : part), revision: model.revision + 1 };
}


export type CadClearanceMeasurement = {
  id: string;
  partId: string;
  otherPartId?: string;
  clearanceMm: number | null;
  status: "measured-unverified" | "interference" | "not-present" | "input-required";
  note: string;
};
export type LiftMaintenanceAccessAudit = {
  arrangement: "mr" | "mrl" | "hydraulic";
  status: "review-required" | "blocked" | "not-applicable";
  measurements: CadClearanceMeasurement[];
  findings: string[];
  note: string;
};
function boxClearanceMm(a: CadPart, b: CadPart): number {
  const dx=Math.max(0,a.x-(b.x+b.width),b.x-(a.x+a.width));
  const dy=Math.max(0,a.y-(b.y+b.depth),b.y-(a.y+a.depth));
  const dz=Math.max(0,a.z-(b.z+b.height),b.z-(a.z+a.height));
  return Math.hypot(dx,dy,dz);
}
function clearanceMeasurement(id:string,a:CadPart|undefined,b:CadPart|undefined,note:string):CadClearanceMeasurement {
  if(!a||!b)return {id,partId:a?.id??b?.id??id,otherPartId:a&&b?b.id:undefined,clearanceMm:null,status:"not-present",note};
  const clearance=boxClearanceMm(a,b);
  return {id,partId:a.id,otherPartId:b.id,clearanceMm:clearance,status:clearance<=EPSILON?"interference":"measured-unverified",note};
}
/**
 * Reports actual AABB gaps from the generated CAD envelopes. No normative
 * minimum is invented: without a selected manufacturer's drawing or an
 * explicitly supplied standard clearance, a positive gap remains unverified.
 */
export function auditLiftClearances(model:LiftCadModel):{measurements:CadClearanceMeasurement[];maintenance:LiftMaintenanceAccessAudit} {
  const find=(kind:CadPartKind)=>model.parts.find(part=>part.kind===kind);
  const car=find("car"),counterweight=find("counterweight"),leftRail=model.parts.find(part=>part.id==="rail-left"),rightRail=model.parts.find(part=>part.id==="rail-right");
  const bufferCar=model.parts.find(part=>part.id==="buffer-car");
  const machine=find("traction-machine"),room=find("machine-room"),shaft=find("shaft"),powerUnit=find("hydraulic-power-unit");
  const maintenanceWork=model.parts.find(part=>part.id==="machine-maintenance-work-envelope");
  const extractionPath=model.parts.find(part=>part.id==="machine-extraction-path");
  const measurements:CadClearanceMeasurement[]=[
    clearanceMeasurement("car-left-rail",car,leftRail,"فاصله پاکت کابین تا ریل چپ؛ حداقل مجاز باید از نقشه ریل/کفشک و استاندارد پروژه وارد شود."),
    clearanceMeasurement("car-right-rail",car,rightRail,"فاصله پاکت کابین تا ریل راست؛ حداقل مجاز باید از نقشه ریل/کفشک و استاندارد پروژه وارد شود."),
    clearanceMeasurement("counterweight-left-rail",counterweight,leftRail,"فاصله پاکت وزنه تا ریل چپ؛ تکیه‌گاه و کفشک وزنه در این پاکت ساده‌سازی شده‌اند."),
    clearanceMeasurement("counterweight-right-rail",counterweight,rightRail,"فاصله پاکت وزنه تا ریل راست؛ تکیه‌گاه و کفشک وزنه در این پاکت ساده‌سازی شده‌اند."),
    clearanceMeasurement("car-buffer",car,bufferCar,"فاصله فعلی کابین تا بافر؛ برای کنترل انتهای کورس باید با موقعیت پایین‌ترین توقف و کورس/فشردگی مجاز بافر تطبیق داده شود."),
    clearanceMeasurement("counterweight-buffer",counterweight,model.parts.find(part=>part.id==="buffer-counterweight"),"فاصله وزنه تا بافر وزنه؛ در صورت نبود بافر مستقل، جانمایی آن تأیید نشده است."),
    clearanceMeasurement("machine-car",machine,car,"فاصله ماشین تا پاکت کابین در وضعیت فعلی؛ مسیر نصب و تعمیر نیز باید جداگانه بررسی شود."),
    clearanceMeasurement("machine-counterweight",machine,counterweight,"فاصله ماشین تا پاکت وزنه در وضعیت فعلی."),
    clearanceMeasurement("machine-left-rail",machine,leftRail,"فاصله ماشین تا ریل چپ."),
    clearanceMeasurement("machine-right-rail",machine,rightRail,"فاصله ماشین تا ریل راست."),
  ];
  const bufferDatumMeasurement=(id:string,part:CadPart|undefined,stopZ:number|undefined,contactZ:number|undefined,note:string):CadClearanceMeasurement=>{
    if(!part||stopZ===undefined||contactZ===undefined||!Number.isFinite(stopZ)||!Number.isFinite(contactZ))return {id,partId:part?.id??id,clearanceMm:null,status:"input-required",note};
    const approach=stopZ-contactZ;
    return {id,partId:part.id,clearanceMm:approach,status:approach>EPSILON?"measured-unverified":"interference",note};
  };
  if(model.parameters.drive==="traction"){
    measurements.push(
      bufferDatumMeasurement("car-buffer-terminal-approach",bufferCar,model.parameters.carLowestStopZMm,model.parameters.carBufferContactZMm,"فاصله عمودی بین پایین‌ترین توقف عادی کابین و نقطه تماس اولیه بافر؛ دیتاشیت کورس، ظرفیت انرژی و نصب هنوز باید تأیید شوند."),
      bufferDatumMeasurement("counterweight-buffer-terminal-approach",model.parts.find(part=>part.id==="buffer-counterweight"),model.parameters.counterweightLowestStopZMm,model.parameters.counterweightBufferContactZMm,"فاصله عمودی بین پایین‌ترین توقف وزنه و نقطه تماس اولیه بافر وزنه؛ مقدار باید از نقشه جانمایی و دیتاشیت بافر بیاید."),
    );
  }
  const accessRequiredWidth=Math.max(model.parameters.machineServiceRouteWidthMm??0,model.parameters.machineExtractionPathWidthMm??0);
  if(model.parameters.drive==="traction"){
    const accessConfigured=Boolean(model.parameters.machineServiceAccessSide&&
      (model.parameters.machineServiceClearanceMm??0)>0&&(model.parameters.machineServiceRouteWidthMm??0)>0&&
      (model.parameters.machineAccessDoorWidthMm??0)>0&&(model.parameters.machineExtractionPathWidthMm??0)>0&&
      (model.parameters.machineExtractionPathHeightMm??0)>0&&maintenanceWork&&extractionPath);
    measurements.push(
      {id:"machine-service-work-envelope",partId:maintenanceWork?.id??"machine-maintenance-work-envelope",clearanceMm:accessConfigured?model.parameters.machineServiceClearanceMm??null:null,status:accessConfigured?"measured-unverified":"input-required",note:"عمق پاکت کار تعمیراتی از ورودی پروژه ساخته شده است؛ معیار استانداردی و تجهیزات واقعی کار هنوز تأیید نشده‌اند."},
      {id:"machine-extraction-route-width",partId:extractionPath?.id??"machine-extraction-path",clearanceMm:accessConfigured?Math.min(model.parameters.machineServiceRouteWidthMm??0,model.parameters.machineExtractionPathWidthMm??0):null,status:accessConfigured?"measured-unverified":"input-required",note:"عرض مسیر افقی دسترسی/خروج ماشین؛ عرض در، گردش مسیر و تجهیزات حمل باید با نقشه معماری تطبیق داده شوند."},
      {id:"machine-access-door-width",partId:extractionPath?.id??"machine-extraction-path",clearanceMm:accessConfigured?(model.parameters.machineAccessDoorWidthMm??0)-accessRequiredWidth:null,status:accessConfigured&&((model.parameters.machineAccessDoorWidthMm??0)>=accessRequiredWidth)?"measured-unverified":accessConfigured?"interference":"input-required",note:"اختلاف عرض آزاد در با بزرگ‌ترین عرض مسیر دسترسی و خروج؛ جهت بازشو و ارتفاع آزاد در هنوز جداگانه بررسی شوند."},
    );
  }
  if(machine&&room){
    const edgeGaps=[machine.x-room.x,room.x+room.width-(machine.x+machine.width),machine.y-room.y,room.y+room.depth-(machine.y+machine.depth)];
    measurements.push({id:"mr-machine-room-edge-clearance",partId:machine.id,otherPartId:room.id,clearanceMm:Math.min(...edgeGaps),status:edgeGaps.some(gap=>gap<0)?"interference":"measured-unverified",note:"کمترین فاصله ماشین تا چهار مرز موتورخانه؛ فضای دسترسی اپراتور، در، نردبان/پله و مسیر بیرون‌آوری ماشین هنوز مدل نشده است."});
  }
  if(powerUnit&&shaft){
    const edgeGaps=[powerUnit.x-shaft.x,shaft.x+shaft.width-(powerUnit.x+powerUnit.width),powerUnit.y-shaft.y,shaft.y+shaft.depth-(powerUnit.y+powerUnit.depth)];
    measurements.push({id:"hydraulic-power-unit-shaft-edge",partId:powerUnit.id,otherPartId:shaft.id,clearanceMm:Math.min(...edgeGaps),status:edgeGaps.some(gap=>gap<0)?"interference":"measured-unverified",note:"فاصله پاوریونیت تا مرزهای پلان چاه؛ محل اتاق/فضای ماشین‌آلات و مسیر سرویس باید از نقشه معماری تأیید شود."});
  }
  if(machine&&shaft&&(model.parameters.machineRoomArrangement??"mrl")==="mrl"){
    const edgeGaps=[machine.x-shaft.x,shaft.x+shaft.width-(machine.x+machine.width),machine.y-shaft.y,shaft.y+shaft.depth-(machine.y+machine.depth)];
    measurements.push({id:"mrl-machine-shaft-edge-clearance",partId:machine.id,otherPartId:shaft.id,clearanceMm:Math.min(...edgeGaps),status:edgeGaps.some(gap=>gap<0)?"interference":"measured-unverified",note:"کمترین فاصله ماشین MRL تا چهار مرز پلان چاه؛ دسترسی تعمیرکار و مسیر بیرون‌آوری مستقل از این فاصله است."});
  }
  const cylinders=model.parts.filter(part=>part.kind==="hydraulic-cylinder");
  for(const footplate of model.parts.filter(part=>part.kind==="hydraulic-footplate")){
    const support=model.parts.find(part=>part.kind==="hydraulic-support"&&part.attachmentPartId===footplate.id);
    const margin=support?Math.min((support.width-footplate.width)/2,(support.depth-footplate.depth)/2):null;
    measurements.push({id:`hydraulic-support-${footplate.id}`,partId:support?.id??footplate.id,otherPartId:footplate.id,clearanceMm:margin,status:margin===null?"input-required":margin>=0?"measured-unverified":"interference",note:"پوشش سطحی تکیه‌گاه زیر صفحه جک؛ ظرفیت بتن، فشار تماسی و انتقال بار باید با محاسبه سازه‌ای تأیید شوند."});
  }
  const holeDiameters=model.hydraulicJackGeometry?.features.filter(feature=>feature.kind==="mounting-hole").map(feature=>feature.dimensions.diameterMm??0)??[];
  if(model.parameters.drive==="hydraulic"){
    const marginMeasurement=(id:string,demand:number|undefined,capacity:number|undefined,note:string):CadClearanceMeasurement=>({id,partId:"hydraulic-structural-design",clearanceMm:demand!==undefined&&capacity!==undefined?capacity-demand:null,status:demand===undefined||capacity===undefined?"input-required":capacity-demand>EPSILON?"measured-unverified":"interference",note});
    measurements.push(
      marginMeasurement("hydraulic-anchor-tension-capacity-margin",model.parameters.hydraulicAnchorTensionDemandKN,model.parameters.hydraulicAnchorTensionCapacityKN,"حاشیه ظرفیت کششی هر انکر؛ تقاضا و ظرفیت باید از محاسبات معتبر سازه‌ای وارد شوند."),
      marginMeasurement("hydraulic-anchor-shear-capacity-margin",model.parameters.hydraulicAnchorShearDemandKN,model.parameters.hydraulicAnchorShearCapacityKN,"حاشیه ظرفیت برشی هر انکر؛ اثر گروهی و اندرکنش کشش/برش در این مقایسه ساده محاسبه نمی‌شود."),
      marginMeasurement("hydraulic-support-bearing-capacity-margin",model.parameters.hydraulicSupportBearingDemandMPa,model.parameters.hydraulicSupportBearingCapacityMPa,"حاشیه فشار تماسی تکیه‌گاه؛ ظرفیت بتن/صفحه باید از محاسبات سازه‌ای وارد شود."),
    );
  }
  if(model.parameters.drive==="hydraulic")measurements.push({
    id:"hydraulic-anchor-hole-fit",partId:"hydraulic-footplate-main",
    clearanceMm:holeDiameters.length&&model.parameters.hydraulicAnchorBoltDiameterMm!==undefined?Math.min(...holeDiameters)-model.parameters.hydraulicAnchorBoltDiameterMm:null,
    status:holeDiameters.length&&model.parameters.hydraulicAnchorBoltDiameterMm!==undefined?(Math.min(...holeDiameters)-model.parameters.hydraulicAnchorBoltDiameterMm)>0?"measured-unverified":"interference":"input-required",
    note:"اختلاف قطر سوراخ نقشه صفحه با قطر انکر واردشده؛ تلرانس نصب، واشر، لبه‌گیری و ظرفیت اتصال در این مقدار لحاظ نشده‌اند."
  });
  cylinders.forEach((cylinder,index)=>{
    if(shaft){const edgeGaps=[cylinder.x-shaft.x,shaft.x+shaft.width-(cylinder.x+cylinder.width),cylinder.y-shaft.y,shaft.y+shaft.depth-(cylinder.y+cylinder.depth)];measurements.push({id:"hydraulic-jack-"+(index+1)+"-shaft-edge",partId:cylinder.id,otherPartId:shaft.id,clearanceMm:Math.min(...edgeGaps),status:edgeGaps.some(gap=>gap<0)?"interference":"measured-unverified",note:"کمترین فاصله پاکت جک تا مرزهای پلان چاه؛ فضای مهار و اتصالات در این اندازه‌گیری منظور نشده است."});}
    measurements.push(
      clearanceMeasurement("hydraulic-jack-"+(index+1)+"-car",cylinder,find("car"),"فاصله پاکت جک تا کابین؛ پاکت اتصالات، مهارها و خمش لوله هنوز جداگانه مدل نشده است."),
      clearanceMeasurement("hydraulic-jack-"+(index+1)+"-left-rail",cylinder,leftRail,"فاصله پاکت جک تا ریل چپ."),
      clearanceMeasurement("hydraulic-jack-"+(index+1)+"-right-rail",cylinder,rightRail,"فاصله پاکت جک تا ریل راست."),
      clearanceMeasurement("hydraulic-jack-"+(index+1)+"-power-unit",cylinder,powerUnit,"فاصله جک تا پاوریونیت؛ مسیر لوله و دسترسی سرویس مستقل بررسی شود."),
    );
    for(const rail of [leftRail,rightRail])if(rail)measurements.push(clearanceMeasurement("hydraulic-jack-"+(index+1)+"-shaft-"+rail.id,cylinder,rail,"فاصله جک تا ریل؛ معیار مجاز باید از نقشه جانمایی تأییدشده وارد شود."));
  });
  for(let index=0;index<cylinders.length;index++)for(let other=index+1;other<cylinders.length;other++)measurements.push(
    clearanceMeasurement("hydraulic-jacks-"+(index+1)+"-"+(other+1),cylinders[index],cylinders[other],"فاصله بین پاکت جک‌ها؛ با فاصله محورهای سازنده و فضای اتصالات تطبیق داده شود.")
  );
  const findings:string[]=[];
  let status:LiftMaintenanceAccessAudit["status"]="review-required";
  if(model.parameters.drive==="traction"){
    const arrangement=model.parameters.machineRoomArrangement??"mrl";
    if(!machine){
      findings.push("پاکت ماشین برای ممیزی دسترسی موجود نیست؛ ابتدا ماشین و ابعاد آن را در مدل تعریف کنید.");
      status="blocked";
      return {measurements,maintenance:{arrangement,status,measurements,findings,note:"تا زمان تعریف پاکت ماشین، ممیزی دسترسی و بیرون‌آوری قابل اجرا نیست."}};
    }
    if(arrangement==="mr"&&!room){findings.push("پاکت موتورخانه MR برای ممیزی دسترسی موجود نیست.");status="blocked";}
    const bufferInputs=[
      model.parameters.carLowestStopZMm,model.parameters.counterweightLowestStopZMm,
      model.parameters.carBufferContactZMm,model.parameters.counterweightBufferContactZMm,
      model.parameters.bufferCompressionStrokeMm,model.parameters.bufferRatedSpeedMs,model.parameters.bufferEnergyCapacityKJ,
    ];
    if(bufferInputs.some(value=>value===undefined||!Number.isFinite(value))){findings.push("داده انتهای کورس/بافر ناقص است: پایین‌ترین توقف کابین و وزنه، نقطه تماس هر دو بافر، کورس فشردگی، سرعت ضربه مجاز و ظرفیت انرژی باید از نقشه/دیتاشیت وارد شوند.");status="blocked";}
    else{
      if((model.parameters.carLowestStopZMm as number)<=(model.parameters.carBufferContactZMm as number)||(model.parameters.counterweightLowestStopZMm as number)<=(model.parameters.counterweightBufferContactZMm as number)){findings.push("نقطه تماس بافر باید پایین‌تر از پایین‌ترین توقف عادی متناظر باشد؛ در وضعیت فعلی بافر پیش از توقف عادی درگیر می‌شود یا فاصله ندارد.");status="blocked";}
      if((model.parameters.bufferCompressionStrokeMm as number)<=0||(model.parameters.bufferCompressionStrokeMm as number)>(model.parameters.bufferHeightMm??300)){findings.push("کورس فشردگی بافر باید مثبت و در محدوده پاکت ارتفاعی بافر باشد.");status="blocked";}
      if((model.parameters.bufferRatedSpeedMs as number)<model.parameters.speedMs){findings.push("سرعت ضربه مجاز بافر از سرعت نامی آسانسور کمتر است.");status="blocked";}
      if((model.parameters.bufferEnergyCapacityKJ as number)<=0){findings.push("ظرفیت جذب انرژی بافر باید مثبت و مستند باشد.");status="blocked";}
      findings.push("نقاط تماس و فاصله تا توقف عادی اندازه‌گیری شده‌اند؛ ظرفیت جذب انرژی، مشخصه ضربه، نصب، فشردگی واقعی و انطباق استانداردی بافر هنوز باید با مدارک سازنده تأیید شوند.");
    }
    if(!maintenanceWork||!extractionPath){
      findings.push("پاکت کار تعمیراتی و مسیر افقی دسترسی/بیرون‌آوری ماشین تعریف نشده‌اند؛ سمت دسترسی، عمق کار، عرض مسیر، عرض در و پاکت خروج باید وارد شوند.");
      status="blocked";
    }else{
      const machineCrossSection= model.parameters.machineServiceAccessSide?.startsWith("x") ? machine.depth : machine.width;
      if(accessRequiredWidth<(machineCrossSection-EPSILON)){findings.push("عرض پاکت خروج از عرض مقطع ماشین کمتر است؛ بیرون‌آوری بدون چرخش/بازکردن قطعات قابل اثبات نیست.");status="blocked";}
      if((model.parameters.machineAccessDoorWidthMm??0)<accessRequiredWidth){findings.push("عرض آزاد در دسترسی از عرض مسیر سرویس/خروج کمتر است.");status="blocked";}
      if((model.parameters.machineExtractionPathHeightMm??0)<machine.height){findings.push("ارتفاع پاکت مسیر خروج از ارتفاع ماشین کمتر است.");status="blocked";}
      const accessBounds=arrangement==="mr"?room:shaft;
      if(!accessBounds||[maintenanceWork,extractionPath].some(part=>part.width<=0||part.depth<=0||part.height<=0||
        part.x<accessBounds.x-EPSILON||part.y<accessBounds.y-EPSILON||part.z<accessBounds.z-EPSILON||
        part.x+part.width>accessBounds.x+accessBounds.width+EPSILON||part.y+part.depth>accessBounds.y+accessBounds.depth+EPSILON||
        part.z+part.height>accessBounds.z+accessBounds.height+EPSILON)){
        findings.push("پاکت کار یا مسیر خروج از محدوده سه‌بعدی موتورخانه/چاه خارج شده یا ابعاد مؤثر آن صفر/منفی است.");
        status="blocked";
      }
      const obstacles=model.parts.filter(part=>![machine.id,maintenanceWork.id,extractionPath.id,"machine-access-door-leaf","machine-vertical-access-envelope","machine-maintenance-platform","machine-vertical-extraction-path","machine-hoist-envelope","shaft-main","machine-room-main"].includes(part.id)&&
        (boxOverlap3d(maintenanceWork,part)||boxOverlap3d(extractionPath,part)));
      if(obstacles.length){findings.push("مسیر یا فضای کار تعمیراتی با قطعات زیر تداخل دارد: "+obstacles.map(part=>part.id).join("، "));status="blocked";}
      const verticalRequiredParts = ["machine-access-door-leaf","machine-vertical-access-envelope","machine-maintenance-platform","machine-vertical-extraction-path","machine-hoist-envelope"];
      const verticalParts = verticalRequiredParts.map(id=>model.parts.find(part=>part.id===id));
      const verticalConfigured = verticalParts.every((part):part is CadPart=>Boolean(part)) && model.parameters.machineAccessDoorOpen === true;
      if (!verticalConfigured) { findings.push("زیرساخت دسترسی عمودی MR/MRL ناقص است: لنگه در در وضعیت باز، پاکت دسترسی عمودی، سکوی تعمیراتی، مسیر عمودی خروج و پاکت بالابر باید با ابعاد مستند تعریف شوند."); status="blocked"; }
      else {
        const [accessDoor,verticalAccess,platform,verticalExtraction,hoist] = verticalParts as CadPart[];
        if ((model.parameters.machineAccessDoorHeightMm??0) < machine.height || (model.parameters.machineAccessDoorWidthMm??0) < accessRequiredWidth) { findings.push("دهانه آزاد در دسترسی از ابعاد ماشین/مسیر موردنیاز کوچک‌تر است."); status="blocked"; }
        if ((model.parameters.machineHoistCapacityKg??0) < (model.parameters.tractionMachineMassKg??Number.POSITIVE_INFINITY)) { findings.push("ظرفیت نامی بالابر از جرم واردشده ماشین کمتر است یا داده جرم/ظرفیت معتبر نیست."); status="blocked"; }
        const container=arrangement==="mr"?room:shaft;
        const contained=(part:CadPart)=>Boolean(container)&&part.x>=container!.x-EPSILON&&part.y>=container!.y-EPSILON&&part.z>=container!.z-EPSILON&&part.x+part.width<=container!.x+container!.width+EPSILON&&part.y+part.depth<=container!.y+container!.depth+EPSILON&&part.z+part.height<=container!.z+container!.height+EPSILON;
        if (![accessDoor,verticalAccess,platform,verticalExtraction,hoist].every(contained)) { findings.push("یکی از اجزای دسترسی عمودی، سکو، در یا تجهیزات بالابری خارج از محدوده سه‌بعدی موتورخانه/چاه قرار گرفته است."); status="blocked"; }
        const accessObstacles=model.parts.filter(part=>![accessDoor.id,verticalAccess.id,platform.id,verticalExtraction.id,hoist.id,machine.id,"traction-sheave-drive",maintenanceWork?.id,extractionPath?.id,"shaft-main","machine-room-main"].includes(part.id)&&(boxOverlap3d(verticalAccess,part)||boxOverlap3d(verticalExtraction,part)));
        if(accessObstacles.length){findings.push("پاکت دسترسی/بیرون‌آوری عمودی با قطعات زیر تداخل دارد: "+accessObstacles.map(part=>part.id).join("، "));status="blocked";}
        findings.push("پاکت‌های در، دسترسی عمودی، سکوی تعمیراتی، مسیر عمودی خروج و بالابر در مدل ثبت شدند؛ ظرفیت سازه‌ای سکو/نقاط اتصال، بازشوی واقعی، گواهی بالابر و مسیر بار هنوز نیازمند نقشه و مدرک معتبر هستند.");
      }
    }
    findings.push("حداقل فضای کار و مسیر خروج هنوز تأیید استانداردی/سازنده ندارد؛ ابعاد ورودی صرفاً مبنای ممیزی هندسی هستند.");
    return {measurements,maintenance:{arrangement,status,measurements,findings,note:"پاکت‌های افقی کار و بیرون‌آوری MR/MRL در مدل ساخته می‌شوند؛ پذیرش نهایی تا تطبیق با نقشه معماری، الزامات دسترسی و مدارک سازنده باز می‌ماند."}};
  }
  const configuredCount=model.parameters.hydraulicCylinderCount??0;
  if(configuredCount<=0||cylinders.length!==configuredCount){status="blocked";findings.push("تعداد جک‌های هندسی با تعداد تعریف‌شده یکسان نیست یا تعداد جک انتخاب نشده است.");}
  const placement=model.parameters.hydraulicCylinderPlacement;
  if(!placement){status="blocked";findings.push("نوع آرایش جک انتخاب نشده است؛ جانمایی مرکزی، جانبی یا دوطرفه باید صریح باشد.");}
  if(placement==="center"&&configuredCount!==1){status="blocked";findings.push("آرایش مرکزی در این مدل فقط برای یک جک تعریف شده است؛ تعداد جک با آرایش انتخابی سازگار نیست.");}
  if(placement==="side"&&configuredCount!==1){status="blocked";findings.push("آرایش جانبی تک‌جک است؛ برای دو جک باید آرایش دوطرفه و محور جفت مشخص شود.");}
  if(placement==="twin-side"&&(configuredCount!==2||!(model.parameters.hydraulicCylinderSpacingMm&&model.parameters.hydraulicCylinderSpacingMm>0)||!(model.parameters.hydraulicCylinderPairAxis==="x"||model.parameters.hydraulicCylinderPairAxis==="y"))){status="blocked";findings.push("آرایش دوطرفه به دقیقاً دو جک، فاصله مرکز تا مرکز و محور جفت X یا Y نیاز دارد.");}
  if(configuredCount>0&&placement!=="center"&&(model.parameters.hydraulicCylinderXmm===undefined||model.parameters.hydraulicCylinderYmm===undefined)){status="blocked";findings.push("مختصات مرکز آرایش جانبی/دوطرفه وارد نشده است.");}
  if(model.parameters.hydraulicCylinderStrokeMm===undefined&&model.hydraulicJackGeometry?.strokeMm===undefined){status="blocked";findings.push("کورس مستند جک وارد نشده است؛ پاکت حرکت کامل جک قابل تأیید نیست.");}
  const footplates=model.parts.filter(part=>part.kind==="hydraulic-footplate");
  const supports=model.parts.filter(part=>part.id.startsWith("hydraulic-support-"));
  if(footplates.length!==configuredCount){status="blocked";findings.push("برای هر جک باید صفحه زیرجک دارای نقشه و الگوی سوراخ مهار متناظر وجود داشته باشد.");}
  if(supports.length!==configuredCount){status="blocked";findings.push("پاکت تکیه‌گاه سازه‌ای مستقل برای هر صفحه زیرجک تعریف نشده است.");}
  const designLoadsConfigured = (configuredCount===1 && (model.parameters.hydraulicJack1DesignLoadKN??0)>0) || (configuredCount===2 && (model.parameters.hydraulicJack1DesignLoadKN??0)>0 && (model.parameters.hydraulicJack2DesignLoadKN??0)>0);
  if(!designLoadsConfigured){status="blocked";findings.push("بار واکنش طراحی هر جک باید جداگانه از محاسبات سازه وارد شود؛ برای دو جک، بار جک اول و دوم جدا ثبت شوند.");}
  const anchorInputs=[model.parameters.hydraulicJackMountingDrawingRef,model.parameters.hydraulicJackStructuralApprovalRef,model.parameters.hydraulicStructuralCalculationRef,model.parameters.hydraulicReinforcementDrawingRef,model.parameters.hydraulicAnchorBoltGrade].every(value=>typeof value==="string"&&value.trim().length>0)&&
    [model.parameters.hydraulicConcreteStrengthMPa,model.parameters.hydraulicAnchorBoltDiameterMm,model.parameters.hydraulicAnchorEmbedmentMm,model.parameters.hydraulicAnchorEdgeDistanceMm,model.parameters.hydraulicAnchorSpacingMm,model.parameters.hydraulicAnchorTensionDemandKN,model.parameters.hydraulicAnchorShearDemandKN,model.parameters.hydraulicAnchorTensionCapacityKN,model.parameters.hydraulicAnchorShearCapacityKN,model.parameters.hydraulicSupportBearingDemandMPa,model.parameters.hydraulicSupportBearingCapacityMPa,model.parameters.hydraulicJackSupportWidthMm,model.parameters.hydraulicJackSupportDepthMm,model.parameters.hydraulicJackSupportThicknessMm].every(value=>value!==undefined&&Number.isFinite(value)&&value>0);
  if(!anchorInputs){status="blocked";findings.push("ممیزی سازه‌ای ناقص است: مقاومت بتن، مرجع آرماتور، فاصله لبه و محور انکر، تقاضا/ظرفیت کششی و برشی، فشار تماسی و مراجع محاسبات باید ثبت شوند.");}
  else {
    findings.push("ورودی‌های سازه‌ای و مراجع محاسبات ثبت شده‌اند؛ این سامانه فقط تقاضا و ظرفیت اعلام‌شده را مقایسه می‌کند و جایگزین طراحی/امضای مهندس سازه نیست.");
    if((model.parameters.hydraulicAnchorTensionCapacityKN as number)<(model.parameters.hydraulicAnchorTensionDemandKN as number)){status="blocked";findings.push("ظرفیت کششی انکر از تقاضای کششی واردشده کمتر است.");}
    if((model.parameters.hydraulicAnchorShearCapacityKN as number)<(model.parameters.hydraulicAnchorShearDemandKN as number)){status="blocked";findings.push("ظرفیت برشی انکر از تقاضای برشی واردشده کمتر است.");}
    if((model.parameters.hydraulicSupportBearingCapacityMPa as number)<(model.parameters.hydraulicSupportBearingDemandMPa as number)){status="blocked";findings.push("ظرفیت فشار تماسی تکیه‌گاه از فشار طراحی واردشده کمتر است.");}
  }
  if(placement==="twin-side"&&cylinders.length===2){
    const centers=cylinders.map(part=>({x:part.x+part.width/2,y:part.y+part.depth/2}));
    const dx=Math.abs(centers[0].x-centers[1].x),dy=Math.abs(centers[0].y-centers[1].y),spacing=model.parameters.hydraulicCylinderSpacingMm??0;
    const pairValid=model.parameters.hydraulicCylinderPairAxis==="x" ? Math.abs(dx-spacing)<=1e-4&&dy<=1e-4 : Math.abs(dy-spacing)<=1e-4&&dx<=1e-4;
    if(!pairValid){status="blocked";findings.push("فاصله واقعی مراکز جک‌ها با فاصله ورودی و محور جفت X/Y تطبیق ندارد.");}
    if(footplates.length!==2||supports.length!==2||footplates.some(plate=>!supports.some(support=>support.attachmentPartId===plate.id))){status="blocked";findings.push("هر دو جک باید صفحه و تکیه‌گاه مستقل و متصل به همان جک داشته باشند.");}
  }
  if(placement==="side"||placement==="twin-side"){
    findings.push("آرایش جانبی جک باید با نقشه سازه، نقاط مهار، مسیر لوله و پاکت کابین/ریل تطبیق داده شود.");
  }
  if(!powerUnit)findings.push("پاور یونیت در CAD جانمایی نشده؛ ابعاد و مختصات مستند سازنده لازم است.");
  findings.push("فضای سرویس شیرها، اتصالات، تعویض سیلندر و مسیر دسترسی تعمیرکار مدل نشده است؛ فاصله‌های اندازه‌گیری‌شده معیار پذیرش نیستند.");
  return {measurements,maintenance:{arrangement:"hydraulic",status,measurements,findings,note:"ممیزی هیدرولیک تعداد، فاصله، کورس و پاکت‌های موجود را بررسی می‌کند؛ تأیید نهایی به نقشه سازنده جک/پاوریونیت و مسیر سرویس نیاز دارد."}};
}

export function validateCadAssembly(model: LiftCadModel): CadAssemblyIssue[] {
  const issues: CadAssemblyIssue[] = [];
  for (const message of validateElevatorEntranceConfiguration(model.parameters)) issues.push({ severity: "error", partId: "elevator-entrances", message });
  const shaft = model.parts.find(p => p.kind === "shaft");
  if (!shaft) return [{ severity: "error", partId: "", message: "پاکت مرجع چاه در اسمبلی وجود ندارد." }];
  if (model.parameters.drive === "hydraulic") {
    for (const part of model.parts) if (part.kind === "counterweight") {
      issues.push({ severity: "error", partId: part.id, message: "در پیکربندی هیدرولیک فعلی، وزنه تعادل پشتیبانی نمی‌شود و باید از اسمبلی حذف شود." });
    }
  }
  if(model.parameters.drive!=="hydraulic")for(const part of model.parts)if(part.kind==="hydraulic-cylinder"||part.kind==="hydraulic-footplate"||part.kind==="hydraulic-power-unit"||part.kind==="hydraulic-support")issues.push({severity:"error",partId:part.id,message:"قطعه هیدرولیک در پروژه کششی قرار گرفته است؛ محرکه و اسمبلی باید هم‌نوع باشند."});
  for (const part of model.parts) {
    const partShaft = part.groupId === "elevator-group" && part.groupIndex ? model.parts.find(item => item.id === "shaft-main--group-" + part.groupIndex) ?? shaft : shaft;
    if ([part.x, part.y, part.z, part.width, part.depth, part.height].some(v => !Number.isFinite(v))) issues.push({ severity: "error", partId: part.id, message: "مختصات یا اندازه غیرعددی است." });
    if (part.width <= 0 || part.depth <= 0 || part.height <= 0) issues.push({ severity: "error", partId: part.id, message: "ابعاد قطعه باید مثبت باشند." });
    const outsideMachineRoom = (part.kind === "traction-machine" || part.kind === "maintenance-access" || part.kind === "machine-extraction-path" || part.kind === "machine-access-door" || part.kind === "machine-vertical-access" || part.kind === "machine-maintenance-platform" || part.kind === "machine-vertical-extraction-path" || part.kind === "machine-hoist") && model.parameters.drive === "traction" && model.parameters.machineRoomArrangement === "mr";
    const outsideShaft = part.kind === "machine-room" || part.kind === "hydraulic-power-unit" || part.kind === "hydraulic-footplate" || part.kind === "hydraulic-support" || outsideMachineRoom;
    if (part.kind !== "shaft" && !outsideShaft) {
      const outsideXY = part.x < partShaft.x - EPSILON || part.y < partShaft.y - EPSILON || part.x + part.width > partShaft.x + partShaft.width + EPSILON || part.y + part.depth > partShaft.y + partShaft.depth + EPSILON;
      const outsideZ = part.z < partShaft.z - EPSILON || part.z + part.height > partShaft.z + partShaft.height + EPSILON;
      if (outsideXY || outsideZ) issues.push({ severity: "error", partId: part.id, category: "shaft-boundary", message: "پاکت قطعه از مرز سه‌بعدی چاه (X/Y/Z، شامل چاهک و بالاسری) خارج شده است؛ جانمایی و ابعاد باید اصلاح شوند." });
    }
    if(outsideMachineRoom){
      const room=model.parts.find(item=>item.kind==="machine-room");
      if(room&&(part.x<room.x-EPSILON||part.y<room.y-EPSILON||part.x+part.width>room.x+room.width+EPSILON||part.y+part.depth>room.y+room.depth+EPSILON||part.z<room.z-EPSILON||part.z+part.height>room.z+room.height+EPSILON))
        issues.push({severity:"error",partId:part.id,category:"shaft-boundary",message:"پاکت سرویس/ماشین از مرز سه‌بعدی موتورخانه MR خارج شده است."});
    }
  }
  const cars = model.parts.filter(p => p.kind === "car");
  const rails = model.parts.filter(p => p.kind === "guide-rail");
  for (const car of cars) for (const rail of rails) {
    const overlap = car.x < rail.x + rail.width && car.x + car.width > rail.x && car.y < rail.y + rail.depth && car.y + car.depth > rail.y;
    if (overlap) issues.push({ severity: "warning", partId: rail.id, message: `پاکت ریل با کابین ${car.id} تداخل هندسی دارد؛ موقعیت و نوع ریل باید بازبینی شود.` });
  }
  if(model.parameters.drive==="hydraulic"&&model.parameters.hydraulicPowerUnitCatalogId&&!model.parts.some(part=>part.kind==="hydraulic-power-unit"))issues.push({severity:"warning",partId:"hydraulic-power-unit-main",message:"پاور یونیت فقط به‌صورت مرجع کاتالوگی ثبت شده است؛ ابعاد منابع یا پیکربندی سفارش هنوز تأیید نشده و تا دریافت نقشه عمومی سازنده در CAD جانمایی نمی‌شود."});
  if(model.parts.some(part=>part.kind==="hydraulic-power-unit")&&MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===model.parameters.hydraulicPowerUnitCatalogId)?.geometryStatus==="published-envelope-only")issues.push({severity:"warning",partId:"hydraulic-power-unit-main",message:"پاور یونیت فقط با پاکت بیرونی کاتالوگ مدل شده است؛ اجزای داخلی، محل دقیق پورت‌ها و نسخه جاری سفارش تأیید نشده‌اند."});
  const footplates=model.parts.filter(part=>part.kind==="hydraulic-footplate");
  const supports=model.parts.filter(part=>part.kind==="hydraulic-support");
  for(const footplate of footplates)if(footplate.x<0||footplate.y<0||footplate.x+footplate.width>shaft.width||footplate.y+footplate.depth>shaft.depth)issues.push({severity:"error",partId:footplate.id,message:"صفحه زیر جک و الگوی سوراخ‌های مهار از محدوده چاه خارج شده‌اند؛ مختصات مرکز جک باید اصلاح شود."});
  if(model.parameters.drive==="hydraulic"&&supports.length!==model.parts.filter(part=>part.kind==="hydraulic-cylinder").length)issues.push({severity:"error",partId:"hydraulic-support",message:"برای هر جک باید یک پاکت تکیه‌گاه سازه‌ای مستقل تعریف شود."});
  for(const support of supports){
    if(support.x<0||support.y<0||support.x+support.width>shaft.width||support.y+support.depth>shaft.depth)issues.push({severity:"error",partId:support.id,category:"shaft-boundary",message:"پاکت پلان تکیه‌گاه سازه‌ای جک از محدوده چاهک خارج شده است."});
    const footplate=footplates.find(part=>part.id===support.attachmentPartId);
    if(!footplate)issues.push({severity:"error",partId:support.id,message:"تکیه‌گاه سازه‌ای به صفحه زیرجک متناظر متصل نشده است."});
    else if(support.width<footplate.width||support.depth<footplate.depth)issues.push({severity:"error",partId:support.id,message:"ابعاد پلان تکیه‌گاه از صفحه زیرجک کوچک‌تر است؛ انتقال بار و لبه‌گیری باید اصلاح شود."});
  }
  if(model.hydraulicJackGeometry){
    const holes=model.hydraulicJackGeometry.features.filter(feature=>feature.kind==="mounting-hole");
    if(holes.length!==4)issues.push({severity:"error",partId:footplates[0]?.id??"hydraulic-cylinder-1",message:"الگوی مهار جک Hydronic باید دقیقاً چهار سوراخ مستند داشته باشد."});
    const base=footplates[0];
    for(const footplate of footplates){
      const dx=base?footplate.x-base.x:0,dy=base?footplate.y-base.y:0;
      for(const hole of holes){const radius=(hole.dimensions.diameterMm??0)/2,hx=hole.origin.x+dx,hy=hole.origin.y+dy;if(hx-radius<footplate.x||hx+radius>footplate.x+footplate.width||hy-radius<footplate.y||hy+radius>footplate.y+footplate.depth)issues.push({severity:"error",partId:footplate.id,message:"یکی از سوراخ‌های مهار خارج از محدوده صفحه زیر جک قرار گرفته است."});}
    }
    if(footplates.length>0)issues.push({severity:"warning",partId:footplates[0].id,message:"ابعاد صفحه و چهار سوراخ مهار از نقشه بازسازی شده‌اند؛ کلاس پیچ/انکر، عمق کاشت، مقاومت بتن و محاسبه بار مهار هنوز تأیید نشده‌اند."});
    const holeDiameter=Math.min(...holes.map(hole=>hole.dimensions.diameterMm??0));
    if(model.parameters.hydraulicAnchorBoltDiameterMm!==undefined&&model.parameters.hydraulicAnchorBoltDiameterMm>holeDiameter)issues.push({severity:"error",partId:footplates[0]?.id??"hydraulic-footplate-main",message:"قطر انکر واردشده از قطر سوراخ مستند صفحه بزرگ‌تر است؛ این آرایش قابل نصب نیست."});
  }
  const ropesForLayout=model.paths??[];
  if(ropesForLayout.length>0){
    const layout=model.ropeLayout;
    if(!layout)issues.push({severity:"warning",partId:"traction-rope-layout",message:"فاصله‌گذاری طناب‌ها و عرض موردنیاز فلکه هنوز محاسبه نشده است."});
    else{
      if(layout.spacingSource==="provisional-diameter-derived")issues.push({severity:"warning",partId:"traction-rope-layout",message:"فاصله مرکز تا مرکز طناب‌ها از حداقل هندسی مشتق شده و تا ورود فاصله مستند سازنده، فاصله شیارهای واقعی محسوب نمی‌شود."});
      if(layout.minimumSurfaceGapMm<0)issues.push({severity:"error",partId:"traction-rope-layout",category:"rope-crossing",message:"قطر طناب‌ها از فاصله مرکز تا مرکز بیشتر است؛ طناب‌ها در مقطع عرضی با هم تداخل دارند."});
      if(model.parameters.tractionRopeMinimumClearanceMm!==undefined&&layout.minimumSurfaceGapMm<model.parameters.tractionRopeMinimumClearanceMm-EPSILON)issues.push({severity:"error",partId:"traction-rope-layout",category:"rope-crossing",message:"فاصله سطحی طناب‌ها از حداقل لقی تعیین‌شده کمتر است."});
      if(layout.availableFaceWidthMm===undefined)issues.push({severity:"warning",partId:"traction-rope-layout",message:"عرض مؤثر سطح فلکه از نقشه سازنده وارد نشده؛ جاگیری نهایی شیارها روی فلکه تأیید نشده است."});
      else if(layout.fitsSheaveFace===false)issues.push({severity:"error",partId:"traction-rope-layout",message:"عرض موردنیاز آرایش طناب‌ها از عرض مؤثر فلکه بیشتر است."});
    }
    if(model.parameters.tractionSheaveGrooveCount!==undefined&&model.parameters.tractionSheaveGrooveCount!==ropesForLayout.length)issues.push({severity:"error",partId:"traction-rope-layout",message:"تعداد شیارهای فلکه با تعداد طناب‌های تعریف‌شده یکسان نیست."});
    if(model.parameters.tractionSuspensionRatio===2&&model.parameters.tractionRopeAnchorClearanceMm===undefined)issues.push({severity:"warning",partId:"traction-rope-layout",message:"فاصله طناب از بدنه کابین و وزنه تعادل در آرایش ۲:۱ هنوز از ورودی مستند نشده است."});
    if(model.parameters.tractionRopeAnchorClearanceMm!==undefined&&(!Number.isFinite(model.parameters.tractionRopeAnchorClearanceMm)||model.parameters.tractionRopeAnchorClearanceMm<0))issues.push({severity:"error",partId:"traction-rope-layout",message:"فاصله طناب از بدنه متحرک باید عددی و نامنفی باشد."});
    const anchorParts=model.parts.filter(part=>part.kind==="rope-anchor");
    const dimensionsConfigured=[model.parameters.tractionRopeAnchorWidthMm,model.parameters.tractionRopeAnchorDepthMm,model.parameters.tractionRopeAnchorHeightMm].every(value=>value!==undefined&&Number.isFinite(value)&&value>0);
    if(!dimensionsConfigured)issues.push({severity:"warning",partId:"traction-rope-anchors",message:"نقاط اتصال طناب ثبت شده‌اند، اما به‌دلیل نبود سه بُعد مهار، پاکت هندسی سخت‌افزار ساخته نشده است."});
    else if(anchorParts.length<ropesForLayout.length*2)issues.push({severity:"error",partId:"traction-rope-anchors",message:"برای هر طناب باید دو پاکت مهار ابتدا و انتها ساخته شود."});
    if(anchorParts.length>0)issues.push({severity:"warning",partId:"traction-rope-anchors",message:"مهارها فقط پاکت ابعادی قابل‌تنظیم هستند؛ نوع سوکت/گوه، پیچ، ظرفیت کششی، عمق کاشت و جزئیات اتصال هنوز از نقشه سازنده تأیید نشده‌اند."});
    for(const rope of ropesForLayout){
      if(!rope.startAnchorId||!rope.endAnchorId)issues.push({severity:"error",partId:rope.id,message:"شناسه مهار ابتدا یا انتهای مسیر طناب تعریف نشده است."});
      if(dimensionsConfigured&&(!anchorParts.some(part=>part.id===rope.startAnchorId)||!anchorParts.some(part=>part.id===rope.endAnchorId)))issues.push({severity:"error",partId:rope.id,message:"پاکت مهار متناظر با یکی از دو انتهای طناب در اسمبلی وجود ندارد."});
    }
  }
  const bufferPairs=[
    {buffer:model.parts.find(part=>part.id==="buffer-car"),moving:model.parts.find(part=>part.kind==="car"),contactZ:model.parameters.carBufferContactZMm,stopZ:model.parameters.carLowestStopZMm,label:"کابین"},
    {buffer:model.parts.find(part=>part.id==="buffer-counterweight"),moving:model.parts.find(part=>part.kind==="counterweight"),contactZ:model.parameters.counterweightBufferContactZMm,stopZ:model.parameters.counterweightLowestStopZMm,label:"وزنه"},
  ];
  for(const pair of bufferPairs)if(pair.buffer&&pair.moving&&boxOverlap3d(pair.buffer,pair.moving)){
    const penetration=pair.buffer.z+pair.buffer.height-pair.moving.z;
    const stroke=model.parameters.bufferCompressionStrokeMm;
    const validContact=pair.contactZ!==undefined&&pair.stopZ!==undefined&&stroke!==undefined&&
      pair.moving.z<=pair.stopZ+EPSILON&&pair.moving.z<=pair.contactZ+EPSILON&&
      pair.moving.z>=pair.contactZ-stroke-EPSILON&&penetration<=stroke+EPSILON;
    if(!validContact)issues.push({severity:"error",partId:pair.buffer.id,otherPartId:pair.moving.id,category:"part-interference",message:`درگیری بافر ${pair.label} خارج از محدوده تماس/فشردگی مستند است؛ تراز تماس، پایین‌ترین توقف و کورس مجاز بافر باید اصلاح شوند.`});
  }

  const doorLeaves=model.parts.filter(part=>part.kind==="door-leaf");
  for(let i=0;i<doorLeaves.length;i++)for(let j=i+1;j<doorLeaves.length;j++){
    const first=doorLeaves[i],second=doorLeaves[j];
    if(first.doorAssemblyId!==second.doorAssemblyId)continue;
    if(boxOverlap3d(first,second))issues.push({severity:"error",partId:first.id,otherPartId:second.id,category:"door-mechanism-interference",message:"دو لته متعلق به یک مجموعه در وضعیت حرکت تعریف‌شده با یکدیگر هم‌پوشانی دارند."});
  }
  const solidParts=model.parts.filter(part=>part.kind!=="shaft"&&part.kind!=="machine-room");
  for(let i=0;i<solidParts.length;i++)for(let j=i+1;j<solidParts.length;j++){
    const a=solidParts[i],b=solidParts[j];if(intentionalPartContact(a,b))continue;
    if(boxOverlap3d(a,b))issues.push({severity:"error",partId:a.id,otherPartId:b.id,category:"part-interference",message:`برخورد حجمی سه‌بعدی بین «${a.name}» و «${b.name}» تشخیص داده شد؛ فاصله‌گذاری و جانمایی باید بازبینی شود.`});
  }
  for(const footplate of footplates){
    const attachedSupports=supports.filter(part=>part.attachmentPartId===footplate.id);
    const attachedCylinders=model.parts.filter(part=>part.kind==="hydraulic-cylinder"&&part.id===footplate.attachmentPartId);
    if(attachedCylinders.length!==1)issues.push({severity:"error",partId:footplate.id,message:"صفحه زیرجک باید دقیقاً به یک جک متناظر متصل باشد."});
    if(attachedSupports.length!==1)issues.push({severity:"error",partId:footplate.id,message:"برای هر صفحه زیرجک باید دقیقاً یک تکیه‌گاه مستقل متصل تعریف شود."});
    const support=attachedSupports[0];
    if(support){
      const coversPlate=support.x<=footplate.x+EPSILON&&support.y<=footplate.y+EPSILON&&support.x+support.width>=footplate.x+footplate.width-EPSILON&&support.y+support.depth>=footplate.y+footplate.depth-EPSILON;
      if(!coversPlate)issues.push({severity:"error",partId:support.id,otherPartId:footplate.id,message:"تکیه‌گاه از نظر موقعیت واقعی، تمام سطح صفحه زیرجک را پوشش نمی‌دهد؛ صرف بزرگ‌تر بودن عرض و عمق کافی نیست."});
      if(Math.abs(support.z+support.height-footplate.z)>1)issues.push({severity:"error",partId:support.id,otherPartId:footplate.id,message:"سطح بالایی تکیه‌گاه با زیر صفحه جک هم‌تراز نیست؛ فاصله یا نفوذ عمودی در اتصال وجود دارد."});
    }
  }
  const hydraulicPorts = new Map<string, HydraulicPortReference>();
  for (const port of [...(model.hydraulicJackGeometry?.ports ?? []), ...(model.hydraulicPortReferences ?? [])]) hydraulicPorts.set(port.id, port);
  for (const route of model.hydraulicPipeRoutes ?? []) {
    for (const routeIssue of validateHydraulicPipeRoute(route, hydraulicPorts)) {
      issues.push({ severity: routeIssue.severity, partId: route.id, category: "hydraulic-pipe-interference", message: routeIssue.message });
    }
    if (route.centerline.length < 2 || !Number.isFinite(route.outerDiameterMm) || route.outerDiameterMm <= 0) continue;
    const radius = route.outerDiameterMm / 2;
    for (let segment = 0; segment < route.centerline.length - 1; segment++) {
      const start = route.centerline[segment], end = route.centerline[segment + 1];
      for (const part of solidParts) {
        if (part.id === "hydraulic-hose-" + route.id) continue;
        const closest = segmentBoxClosest(start, end, part);
        if (closest.distanceSquared > radius * radius + EPSILON) continue;
        const fromPort = hydraulicPorts.get(route.fromPortId), toPort = hydraulicPorts.get(route.toPortId);
        const intentionalStartConnection = segment === 0 && fromPort?.ownerPartId === part.id && closest.t <= 1e-4;
        const intentionalEndConnection = segment === route.centerline.length - 2 && toPort?.ownerPartId === part.id && closest.t >= 1 - 1e-4;
        if (intentionalStartConnection || intentionalEndConnection) continue;
        issues.push({ severity: "error", partId: route.id, otherPartId: part.id, category: "hydraulic-pipe-interference", message: `مسیر شیلنگ هیدرولیک «${route.id}» با پاکت «${part.name}» تداخل حجمی دارد؛ مسیر، فاصله ایمن و محل اتصال باید بازبینی شود.` });
        break;
      }
    }
  }
  const hydraulicRoutes = (model.hydraulicPipeRoutes ?? []).filter(route =>
    route.centerline.length >= 2 && Number.isFinite(route.outerDiameterMm) && route.outerDiameterMm > 0,
  );
  for (let firstIndex = 0; firstIndex < hydraulicRoutes.length; firstIndex++) {
    for (let secondIndex = firstIndex + 1; secondIndex < hydraulicRoutes.length; secondIndex++) {
      const firstRoute = hydraulicRoutes[firstIndex], secondRoute = hydraulicRoutes[secondIndex];
      const sharedPorts = [...new Set([firstRoute.fromPortId, firstRoute.toPortId])]
        .filter(portId => portId === secondRoute.fromPortId || portId === secondRoute.toPortId);
      const connectionZoneMm = Math.max(firstRoute.outerDiameterMm, secondRoute.outerDiameterMm);
      const firstPoints = trimPolyline(
        firstRoute.centerline,
        sharedPorts.includes(firstRoute.fromPortId) ? connectionZoneMm : 0,
        sharedPorts.includes(firstRoute.toPortId) ? connectionZoneMm : 0,
      );
      const secondPoints = trimPolyline(
        secondRoute.centerline,
        sharedPorts.includes(secondRoute.fromPortId) ? connectionZoneMm : 0,
        sharedPorts.includes(secondRoute.toPortId) ? connectionZoneMm : 0,
      );
      if (firstPoints.length < 2 || secondPoints.length < 2) continue;
      const combinedRadius = firstRoute.outerDiameterMm / 2 + secondRoute.outerDiameterMm / 2;
      let collided = false;
      for (let firstSegment = 0; firstSegment < firstPoints.length - 1 && !collided; firstSegment++) {
        for (let secondSegment = 0; secondSegment < secondPoints.length - 1; secondSegment++) {
          const distanceSquared = segmentDistanceSquared(
            firstPoints[firstSegment], firstPoints[firstSegment + 1],
            secondPoints[secondSegment], secondPoints[secondSegment + 1],
          );
          if (distanceSquared <= combinedRadius * combinedRadius + EPSILON) {
            issues.push({
              severity: "error", partId: firstRoute.id, otherPartId: secondRoute.id,
              category: "hydraulic-pipe-interference",
              message: `مسیرهای شیلنگ «${firstRoute.id}» و «${secondRoute.id}» خارج از محدودهٔ اتصال مشترک پورت‌ها با یکدیگر تداخل دارند.`,
            });
            collided = true;
            break;
          }
        }
      }
    }
  }
  for(const rope of model.paths??[]){
    if(rope.points.length<2||!Number.isFinite(rope.diameterMm)||rope.diameterMm<=0){issues.push({severity:"warning",partId:rope.id,category:"rope-interference",message:"مسیر طناب یا قطر آن برای کنترل تداخل معتبر نیست."});continue;}
    const radius=rope.diameterMm/2;
    for(let segment=0;segment<rope.points.length-1;segment++){
      const start=rope.points[segment],end=rope.points[segment+1];
      const segmentBounds={minX:Math.min(start.x,end.x)-radius,maxX:Math.max(start.x,end.x)+radius,minY:Math.min(start.y,end.y)-radius,maxY:Math.max(start.y,end.y)+radius,minZ:Math.min(start.z,end.z)-radius,maxZ:Math.max(start.z,end.z)+radius};
      for(const part of solidParts){
        if(segmentBounds.maxX<part.x||segmentBounds.minX>part.x+part.width||segmentBounds.maxY<part.y||segmentBounds.minY>part.y+part.depth||segmentBounds.maxZ<part.z||segmentBounds.minZ>part.z+part.height)continue;
        if(part.kind==="traction-machine")continue; // The machine remains a coarse envelope containing the sheave, not a solid B-rep.
        if(part.kind==="rope-anchor"&&((part.id===rope.startAnchorId&&segment===0)||(part.id===rope.endAnchorId&&segment===rope.points.length-2)))continue; // Termination contact is intentional at the anchor end face.
        const closest=segmentBoxClosest(start,end,part);
        const pulleyContact=rope.pulleyContactZones?.find(zone=>zone.bodyPartId===part.id);
        if(pulleyContact){
          const segmentDx=end.x-start.x,segmentDz=end.z-start.z;
          const segmentLengthSquared=segmentDx*segmentDx+segmentDz*segmentDz;
          const centerProjection=segmentLengthSquared>EPSILON
            ? Math.max(0,Math.min(1,((pulleyContact.center.x-start.x)*segmentDx+(pulleyContact.center.z-start.z)*segmentDz)/segmentLengthSquared))
            : 0;
          const tangentClosestX=start.x+segmentDx*centerProjection;
          const tangentClosestZ=start.z+segmentDz*centerProjection;
          const tangentRadialDistance=Math.hypot(tangentClosestX-pulleyContact.center.x,tangentClosestZ-pulleyContact.center.z);
          const tangentOnPitchCircle=Math.abs(tangentRadialDistance-pulleyContact.radiusMm)<=0.1+EPSILON;
          const onExpectedWrapArc=segment>=pulleyContact.arcStartSegmentIndex&&segment<=pulleyContact.arcEndSegmentIndex;
          const atIncomingTangent=segment===pulleyContact.incomingTangentSegmentIndex&&centerProjection>=1-1e-4&&tangentOnPitchCircle;
          const atOutgoingTangent=segment===pulleyContact.outgoingTangentSegmentIndex&&centerProjection<=1e-4&&tangentOnPitchCircle;
          if(onExpectedWrapArc||atIncomingTangent||atOutgoingTangent)continue; // Only the source-defined wrap and its exact tangent endpoints are intentional.
        }
        if(closest.distanceSquared>radius*radius+EPSILON)continue;
        if((part.kind==="car"||part.kind==="counterweight")&&(closest.t<1e-4||closest.t>1-1e-4))continue; // Intended tangent/termination at envelope boundary.
        issues.push({severity:"error",partId:rope.id,otherPartId:part.id,category:"rope-interference",message:`مسیر طناب ${rope.ropeIndex} با پاکت «${part.name}» تداخل دارد (segment ${segment}, t=${closest.t.toFixed(3)}, فاصله=${Math.sqrt(closest.distanceSquared).toFixed(2)} mm).`});break;
      }
    }
  }
  const ropes=(model.paths??[]).filter(rope=>rope.points.length>=2&&rope.diameterMm>0);
  for(let i=0;i<ropes.length;i++)for(let j=i+1;j<ropes.length;j++){
    const a=ropes[i],b=ropes[j],minimum=(a.diameterMm+b.diameterMm)/2;let crossed=false;
    for(let ai=0;ai<a.points.length-1&&!crossed;ai++)for(let bi=0;bi<b.points.length-1;bi++){
      if(segmentDistanceSquared(a.points[ai],a.points[ai+1],b.points[bi],b.points[bi+1])<minimum*minimum-EPSILON){crossed=true;break;}
    }
    if(crossed)issues.push({severity:"error",partId:a.id,otherPartId:b.id,category:"rope-crossing",message:`مسیر طناب‌های ${a.ropeIndex} و ${b.ropeIndex} با یکدیگر تداخل دارند.`});
  }
  return issues;
}

export function buildLiftCadModel(input: LiftDesignInput, revision = 1, motionPose?: Pick<ElevatorTractionPose, "carZMm" | "counterweightZMm">): LiftCadModel {
  const shaftW = Math.max(1, input.shaftWidthMm), shaftD = Math.max(1, input.shaftDepthMm);
  const carW = Math.max(1, input.carWidthMm), carD = Math.max(1, input.carDepthMm);
  const carX = (shaftW - carW) / 2, carY = (shaftD - carD) / 2;
  const carZ = motionPose?.carZMm ?? input.travelMm * .45;
  const counterweightZ = motionPose?.counterweightZMm ?? input.travelMm * .45;
  const carCenterX = carX + carW / 2, carCenterY = carY + carD / 2;
  const positiveDimension = (value: number | undefined, fallback: number) => value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback;
  const carHeight = positiveDimension(input.carHeightMm, 2200);
  const railOffset = positiveDimension(input.railOffsetMm, 90);
  const railWidth = positiveDimension(input.railWidthMm, 70);
  const railDepth = positiveDimension(input.railDepthMm, 50);
  const doorThickness = positiveDimension(input.doorThicknessMm, 35);
  const doorHeight = Math.min(positiveDimension(input.doorHeightMm, 2100), carHeight);
  const counterweightWidth = positiveDimension(input.counterweightWidthMm, 140);
  const counterweightDepth = positiveDimension(input.counterweightDepthMm, 420);
  const counterweightHeight = positiveDimension(input.counterweightHeightMm, 1900);
  const bufferWidth = positiveDimension(input.bufferWidthMm, 200);
  const bufferDepth = positiveDimension(input.bufferDepthMm, 200);
  const bufferHeight = positiveDimension(input.bufferHeightMm, 300);
  const carBufferTopZ = input.carBufferContactZMm;
  const counterweightBufferTopZ = input.counterweightBufferContactZMm;
  const carBufferX = input.carBufferXmm ?? carCenterX;
  const carBufferY = input.carBufferYmm ?? carCenterY;
  const machineRoomArrangement = input.machineRoomArrangement ?? "mrl";
  const machineRoomWidth = positiveDimension(input.machineRoomWidthMm, shaftW);
  const machineRoomDepth = positiveDimension(input.machineRoomDepthMm, shaftD);
  const machineRoomHeight = positiveDimension(input.machineRoomHeightMm, 2200);
  const tractionMachineCatalog = input.tractionMachineCatalogId
    ? MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === input.tractionMachineCatalogId && item.category === "traction-machine")
    : undefined;
  const tractionMachineCatalogValue = (label: string): number | undefined => {
    const value = tractionMachineCatalog?.values.find(item => item.label === label)?.value;
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
  };
  const catalogMachineWidth = tractionMachineCatalogValue("Machine dimension A");
  const catalogMachineDepth = input.tractionSheaveDiameterMm === 320
    ? tractionMachineCatalogValue("Machine dimension B · 320 mm sheave")
    : input.tractionSheaveDiameterMm === 210 || input.tractionSheaveDiameterMm === 240
      ? tractionMachineCatalogValue("Machine dimension B · 210/240 mm sheave")
      : undefined;
  const catalogMachineHeight = tractionMachineCatalogValue("Figure 4 overall vertical dimension");
  const tractionMachineWidth = positiveDimension(input.tractionMachineWidthMm, catalogMachineWidth ?? 600);
  const tractionMachineDepth = positiveDimension(input.tractionMachineDepthMm, catalogMachineDepth ?? 700);
  const tractionMachineHeight = positiveDimension(input.tractionMachineHeightMm, catalogMachineHeight ?? 500);
  const provisionalRopeCount = Number.isInteger(input.tractionRopeCount) && (input.tractionRopeCount ?? 0) > 0 ? input.tractionRopeCount as number : 0;
  const provisionalRopeDiameter = positiveDimension(input.tractionRopeDiameterMm, 0);
  const provisionalRopeSpacing = Number.isFinite(input.tractionRopeSpacingMm) && (input.tractionRopeSpacingMm ?? 0) > 0 ? input.tractionRopeSpacingMm as number : Math.max(provisionalRopeDiameter * 2, 24);
  const provisionalRequiredFaceWidth = provisionalRopeDiameter > 0 ? provisionalRopeDiameter + Math.max(0, provisionalRopeCount - 1) * (provisionalRopeCount > 1 ? provisionalRopeSpacing : 0) : 0;
  const tractionSheaveFaceWidth = positiveDimension(input.tractionSheaveFaceWidthMm, Math.max(40, positiveDimension(input.tractionSheaveDiameterMm, 400) * 0.12, provisionalRequiredFaceWidth));
  const ropeSheaveRadius = positiveDimension(input.tractionSheaveDiameterMm, 400) / 2;
  const defaultCounterweightCenterX = shaftW - counterweightWidth - 40 + counterweightWidth / 2;
  const counterweightCenterX = input.tractionSuspensionRatio === 2
    ? Math.min(defaultCounterweightCenterX, shaftW - ropeSheaveRadius - (input.tractionRopeAnchorWidthMm ?? 0) / 2 - 10)
    : defaultCounterweightCenterX;
  const reevingMachineCenterX = input.tractionSuspensionRatio === 2 ? Math.min(carX + carW + 50, shaftW - tractionMachineWidth / 2) : undefined;
  const machineX = input.tractionMachineXmm ?? (reevingMachineCenterX === undefined ? (machineRoomArrangement === "mr" ? (machineRoomWidth - tractionMachineWidth) / 2 : shaftW - tractionMachineWidth - 100) : reevingMachineCenterX - tractionMachineWidth / 2);
  const machineY = input.tractionMachineYmm ?? carCenterY - tractionMachineDepth / 2;
  const machineZ = machineRoomArrangement === "mr" ? input.travelMm + input.overheadMm + (machineRoomHeight - tractionMachineHeight) / 2 : input.travelMm + input.overheadMm - tractionMachineHeight;
  const hydraulicCylinderCatalog=MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===input.hydraulicCylinderCatalogId);
  const hydraulicCylinderCatalogValue=(label:string):number|undefined=>{const value=hydraulicCylinderCatalog?.values.find(item=>item.label===label)?.value;return typeof value==="number"?value:undefined;};
  const hydraulicJackGeometry=buildHydronicMini80x5Geometry(input);
  const hydraulicCatalog=MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===input.hydraulicPowerUnitCatalogId);
  const hydraulicCatalogDimension=(label:string):number|undefined=>{const value=hydraulicCatalog?.values.find(item=>item.label===label)?.value;return typeof value==="number"?value:undefined;};
  const hydraulicCylinderCount=Number.isInteger(input.hydraulicCylinderCount)&&input.hydraulicCylinderCount!>0?input.hydraulicCylinderCount!:0;
  const hydraulicBore=input.hydraulicCylinderBoreMm??hydraulicCylinderCatalogValue("Cylinder outer diameter")??0;
  const hydraulicGeometryCylinder=hydraulicJackGeometry?.features.find(feature=>feature.kind==="cylinder");
  const hydraulicGeometryFootplate=hydraulicJackGeometry?.features.find(feature=>feature.kind==="foot-plate");
  const hydraulicStroke=hydraulicJackGeometry?.strokeMm??input.hydraulicCylinderStrokeMm??(input.hydraulicJackType==="telescopic"?undefined:input.hydraulicRopingRatio?input.travelMm/input.hydraulicRopingRatio:undefined);
  const hydraulicBaseX=input.hydraulicCylinderXmm??(input.hydraulicCylinderPlacement==="center"?shaftW/2:undefined);
  const hydraulicBaseY=input.hydraulicCylinderYmm??(input.hydraulicCylinderPlacement==="center"?shaftD/2:undefined);
  const hydraulicCylinderSpacing=input.hydraulicCylinderSpacingMm;
  const hydraulicPairAxis=input.hydraulicCylinderPairAxis;
  const hydraulicPairSpacingValid=hydraulicCylinderSpacing!==undefined&&Number.isFinite(hydraulicCylinderSpacing)&&hydraulicCylinderSpacing>0;
  const hydraulicArrangementValid=(input.hydraulicCylinderPlacement==="center"&&hydraulicCylinderCount===1)
    ||(input.hydraulicCylinderPlacement==="side"&&hydraulicCylinderCount===1)
    ||(input.hydraulicCylinderPlacement==="twin-side"&&hydraulicCylinderCount===2&&hydraulicPairSpacingValid&&(hydraulicPairAxis==="x"||hydraulicPairAxis==="y"));
  const hydraulicCylinderParts:CadPart[]=input.drive==="hydraulic"&&input.hydraulicJackType!==undefined&&hydraulicArrangementValid&&hydraulicBore>0&&hydraulicStroke!==undefined&&hydraulicStroke>0&&hydraulicBaseX!==undefined&&hydraulicBaseY!==undefined
    ?Array.from({length:hydraulicCylinderCount},(_,index)=>{
      const pairOffset=(index-(hydraulicCylinderCount-1)/2)*(hydraulicCylinderSpacing??0);
      const centerX=hydraulicCylinderCount===1&&hydraulicGeometryCylinder?hydraulicGeometryCylinder.origin.x:hydraulicBaseX+(hydraulicPairAxis==="x"?pairOffset:0);
      const centerY=hydraulicCylinderCount===1&&hydraulicGeometryCylinder?hydraulicGeometryCylinder.origin.y:hydraulicBaseY+(hydraulicPairAxis==="y"?pairOffset:0);
      return {id:`hydraulic-cylinder-${index+1}`,kind:"hydraulic-cylinder" as const,name:`Hydraulic jack ${index+1} · ${hydraulicJackGeometry?"manufacturer-dimensioned partial envelope":"preliminary stroke envelope"}`,x:centerX-hydraulicBore/2,y:centerY-hydraulicBore/2,z:-input.pitMm,width:hydraulicBore,depth:hydraulicBore,height:hydraulicJackGeometry?.overallLengthMm??hydraulicStroke,material:hydraulicJackGeometry?"manufacturer-dimensioned-partial-not-native-brep":"preliminary-stroke-envelope-not-manufacturer-geometry",editable:false};
    })
    :[];
  const hydraulicFootplateParts:CadPart[]=input.drive==="hydraulic"&&hydraulicJackGeometry&&hydraulicGeometryFootplate
    ?hydraulicCylinderParts.map((cylinder,index)=>{
      const cylinderCenterX=cylinder.x+cylinder.width/2,cylinderCenterY=cylinder.y+cylinder.depth/2;
      const baseCenterX=hydraulicGeometryCylinder?.origin.x??(input.hydraulicCylinderXmm??shaftW/2);
      const baseCenterY=hydraulicGeometryCylinder?.origin.y??(input.hydraulicCylinderYmm??shaftD/2);
      const dx=cylinderCenterX-baseCenterX,dy=cylinderCenterY-baseCenterY;
      return {id:index===0?"hydraulic-footplate-main":`hydraulic-footplate-${index+1}`,kind:"hydraulic-footplate" as const,name:`Hydronic MINI 80x5 · jack ${index+1} dimensioned foot plate`,x:hydraulicGeometryFootplate.origin.x-hydraulicGeometryFootplate.dimensions.lengthMm/2+dx,y:hydraulicGeometryFootplate.origin.y-hydraulicGeometryFootplate.dimensions.widthMm/2+dy,z:hydraulicGeometryFootplate.origin.z,width:hydraulicGeometryFootplate.dimensions.lengthMm,depth:hydraulicGeometryFootplate.dimensions.widthMm,height:hydraulicGeometryFootplate.dimensions.thicknessMm,material:"manufacturer-dimensioned-footplate-hole-pattern-retained-in-reference-geometry",editable:false,attachmentPartId:cylinder.id};
    })
    :[];
  const hydraulicSupportParts:CadPart[]=input.drive==="hydraulic"&&hydraulicFootplateParts.length>0&&[input.hydraulicJackSupportWidthMm,input.hydraulicJackSupportDepthMm,input.hydraulicJackSupportThicknessMm].every(value=>value!==undefined&&Number.isFinite(value)&&value>0)
    ?hydraulicFootplateParts.map((footplate,index)=>({id:`hydraulic-support-${index+1}`,kind:"hydraulic-support" as const,name:`Hydraulic jack support envelope ${index+1} · structural design unverified`,x:footplate.x+footplate.width/2-(input.hydraulicJackSupportWidthMm as number)/2,y:footplate.y+footplate.depth/2-(input.hydraulicJackSupportDepthMm as number)/2,z:footplate.z-(input.hydraulicJackSupportThicknessMm as number),width:input.hydraulicJackSupportWidthMm as number,depth:input.hydraulicJackSupportDepthMm as number,height:input.hydraulicJackSupportThicknessMm as number,material:"user-specified-structural-support-envelope-unverified",editable:false,attachmentPartId:footplate.id}))
    :[];
  const hydraulicPowerUnitLength=hydraulicCatalogDimension("Length"),hydraulicPowerUnitWidth=hydraulicCatalogDimension("Width"),hydraulicPowerUnitHeight=hydraulicCatalogDimension("Height");
  const hydraulicPowerUnitPart:CadPart[] = input.drive==="hydraulic"&&hydraulicCatalog&&hydraulicPowerUnitLength&&hydraulicPowerUnitWidth&&hydraulicPowerUnitHeight&&input.hydraulicPowerUnitXmm!==undefined&&input.hydraulicPowerUnitYmm!==undefined
    ?[{id:"hydraulic-power-unit-main",kind:"hydraulic-power-unit",name:`${hydraulicCatalog.manufacturer} ${hydraulicCatalog.designation} · published envelope`,x:input.hydraulicPowerUnitXmm,y:input.hydraulicPowerUnitYmm,z:0,width:hydraulicPowerUnitLength,depth:hydraulicPowerUnitWidth,height:hydraulicPowerUnitHeight,material:"manufacturer-published-envelope-internal-geometry-unverified",editable:false}]
    :[];
  const accessSide=input.machineServiceAccessSide;
  const serviceClearance=input.machineServiceClearanceMm;
  const routeWidth=input.machineServiceRouteWidthMm;
  const extractionWidth=input.machineExtractionPathWidthMm;
  const extractionHeight=input.machineExtractionPathHeightMm;
  const accessContainer={x:0,y:0,width:machineRoomArrangement==="mr"?machineRoomWidth:shaftW,depth:machineRoomArrangement==="mr"?machineRoomDepth:shaftD,z:machineRoomArrangement==="mr"?input.travelMm+input.overheadMm:-input.pitMm,height:machineRoomArrangement==="mr"?machineRoomHeight:input.travelMm+input.pitMm+input.overheadMm};
  const maintenanceAccessParts:CadPart[]=[];
  if(input.drive==="traction"&&accessSide&&serviceClearance!==undefined&&serviceClearance>0&&routeWidth!==undefined&&routeWidth>0&&extractionWidth!==undefined&&extractionWidth>0&&extractionHeight!==undefined&&extractionHeight>0&&input.machineAccessDoorWidthMm!==undefined){
    const corridorWidth=Math.max(routeWidth,extractionWidth);
    let work:{x:number;y:number;z:number;width:number;depth:number;height:number};
    let route:{x:number;y:number;z:number;width:number;depth:number;height:number};
    if(accessSide==="x-min"){
      work={x:machineX-serviceClearance,y:machineY,z:machineZ,width:serviceClearance,depth:tractionMachineDepth,height:tractionMachineHeight};
      route={x:accessContainer.x,y:machineY+tractionMachineDepth/2-corridorWidth/2,z:machineZ,width:work.x-accessContainer.x,depth:corridorWidth,height:extractionHeight};
    }else if(accessSide==="x-max"){
      work={x:machineX+tractionMachineWidth,y:machineY,z:machineZ,width:serviceClearance,depth:tractionMachineDepth,height:tractionMachineHeight};
      route={x:work.x+work.width,y:machineY+tractionMachineDepth/2-corridorWidth/2,z:machineZ,width:accessContainer.x+accessContainer.width-(work.x+work.width),depth:corridorWidth,height:extractionHeight};
    }else if(accessSide==="y-min"){
      work={x:machineX,y:machineY-serviceClearance,z:machineZ,width:tractionMachineWidth,depth:serviceClearance,height:tractionMachineHeight};
      route={x:machineX+tractionMachineWidth/2-corridorWidth/2,y:accessContainer.y,z:machineZ,width:corridorWidth,depth:work.y-accessContainer.y,height:extractionHeight};
    }else{
      work={x:machineX,y:machineY+tractionMachineDepth,z:machineZ,width:tractionMachineWidth,depth:serviceClearance,height:tractionMachineHeight};
      route={x:machineX+tractionMachineWidth/2-corridorWidth/2,y:work.y+work.depth,z:machineZ,width:corridorWidth,depth:accessContainer.y+accessContainer.depth-(work.y+work.depth),height:extractionHeight};
    }
    maintenanceAccessParts.push(
      {id:"machine-maintenance-work-envelope",kind:"maintenance-access",name:"Machine maintenance work envelope · user specified",...work,material:"user-specified-maintenance-envelope-unverified",editable:false},
      {id:"machine-extraction-path",kind:"machine-extraction-path",name:"Machine access and extraction path · user specified",...route,material:"user-specified-extraction-path-unverified",editable:false},
    );
  }
  const verticalAccessParts: CadPart[] = [];
  const verticalAccessInputs = [input.machineAccessDoorHeightMm,input.machineAccessDoorThicknessMm,input.machineAccessDoorXmm,input.machineAccessDoorYmm,input.machineAccessDoorZmm,input.machineVerticalAccessXmm,input.machineVerticalAccessYmm,input.machineVerticalAccessZmm,input.machineVerticalAccessWidthMm,input.machineVerticalAccessDepthMm,input.machineVerticalAccessHeightMm,input.machineMaintenancePlatformXmm,input.machineMaintenancePlatformYmm,input.machineMaintenancePlatformZmm,input.machineMaintenancePlatformWidthMm,input.machineMaintenancePlatformDepthMm,input.machineMaintenancePlatformThicknessMm,input.machineVerticalExtractionXmm,input.machineVerticalExtractionYmm,input.machineVerticalExtractionZmm,input.machineVerticalExtractionWidthMm,input.machineVerticalExtractionDepthMm,input.machineVerticalExtractionHeightMm,input.machineHoistXmm,input.machineHoistYmm,input.machineHoistZmm,input.machineHoistWidthMm,input.machineHoistDepthMm,input.machineHoistHeightMm,input.machineHoistCapacityKg,input.tractionMachineMassKg];
  if (input.drive === "traction" && verticalAccessInputs.every(value => value !== undefined && Number.isFinite(value)) && input.machineAccessDoorOpen !== undefined) {
    verticalAccessParts.push(
      {id:"machine-access-door-leaf",kind:"machine-access-door",name:"MR/MRL access door leaf · entered position",x:input.machineAccessDoorXmm as number,y:input.machineAccessDoorYmm as number,z:input.machineAccessDoorZmm as number,width:input.machineAccessDoorWidthMm??0,depth:input.machineAccessDoorThicknessMm as number,height:input.machineAccessDoorHeightMm as number,material:input.machineAccessDoorOpen?"user-specified-door-leaf-open-state-unverified":"user-specified-door-leaf-closed",editable:false},
      {id:"machine-vertical-access-envelope",kind:"machine-vertical-access",name:"Vertical ladder/stair access clearance · envelope only",x:input.machineVerticalAccessXmm as number,y:input.machineVerticalAccessYmm as number,z:input.machineVerticalAccessZmm as number,width:input.machineVerticalAccessWidthMm as number,depth:input.machineVerticalAccessDepthMm as number,height:input.machineVerticalAccessHeightMm as number,material:"vertical-access-clearance-envelope-ladder-not-modelled",editable:false},
      {id:"machine-maintenance-platform",kind:"machine-maintenance-platform",name:"Machine maintenance platform · structural approval pending",x:input.machineMaintenancePlatformXmm as number,y:input.machineMaintenancePlatformYmm as number,z:input.machineMaintenancePlatformZmm as number,width:input.machineMaintenancePlatformWidthMm as number,depth:input.machineMaintenancePlatformDepthMm as number,height:input.machineMaintenancePlatformThicknessMm as number,material:"user-specified-platform-structural-design-unverified",editable:false},
      {id:"machine-vertical-extraction-path",kind:"machine-vertical-extraction-path",name:"Vertical machine extraction clearance · envelope only",x:input.machineVerticalExtractionXmm as number,y:input.machineVerticalExtractionYmm as number,z:input.machineVerticalExtractionZmm as number,width:input.machineVerticalExtractionWidthMm as number,depth:input.machineVerticalExtractionDepthMm as number,height:input.machineVerticalExtractionHeightMm as number,material:"vertical-extraction-clearance-envelope-unverified",editable:false},
      {id:"machine-hoist-envelope",kind:"machine-hoist",name:"Machine lifting equipment · entered WLL unverified",x:input.machineHoistXmm as number,y:input.machineHoistYmm as number,z:input.machineHoistZmm as number,width:input.machineHoistWidthMm as number,depth:input.machineHoistDepthMm as number,height:input.machineHoistHeightMm as number,material:"user-specified-hoist-envelope-capacity-unverified",editable:false},
    );
  }
  const entranceSides = resolveElevatorEntranceSides(input);
  const doorOpening = input.doorOpening ?? "side";
  const carDoorParts: CadPart[] = entranceSides.map((side, index) => {
    const doorWidth = Math.max(0, input.doorWidthMm);
    const common = { id: index === 0 ? "door-main" : "door-car-" + side, kind: "door" as const, name: "Car entrance · " + side + " · " + doorOpening, z: carZ, height: doorHeight, material: "user-configured-" + doorOpening + "-opening-envelope", editable: true, side, doorOpening, doorAssemblyId: index === 0 ? "door-main" : "door-car-" + side };
    if (side === "front") return { ...common, x: carX + (carW - doorWidth) / 2, y: carY + carD - doorThickness, width: doorWidth, depth: doorThickness };
    if (side === "rear") return { ...common, x: carX + (carW - doorWidth) / 2, y: carY, width: doorWidth, depth: doorThickness };
    if (side === "left") return { ...common, x: carX, y: carY + (carD - doorWidth) / 2, width: doorThickness, depth: doorWidth };
    return { ...common, x: carX + carW - doorThickness, y: carY + (carD - doorWidth) / 2, width: doorThickness, depth: doorWidth };
  });
  const landingDoorParts: CadPart[] = entranceSides.flatMap(side => Array.from({ length: Math.max(1, Math.floor(input.floors)) }, (_, floorIndex) => {
    const doorWidth = Math.max(0, input.doorWidthMm), floorZ = input.floors > 1 ? floorIndex * input.travelMm / (input.floors - 1) : 0;
    const common = { id: "landing-door-" + side + "-floor-" + (floorIndex + 1), kind: "landing-door" as const, name: "Landing entrance · " + side + " · floor " + (floorIndex + 1), z: floorZ, height: doorHeight, material: "landing-door-" + doorOpening + "-envelope-unverified", editable: false, side, doorOpening, doorAssemblyId: "landing-door-" + side + "-floor-" + (floorIndex + 1) };
    if (side === "front") return { ...common, x: (shaftW - doorWidth) / 2, y: shaftD - doorThickness, width: doorWidth, depth: doorThickness };
    if (side === "rear") return { ...common, x: (shaftW - doorWidth) / 2, y: 0, width: doorWidth, depth: doorThickness };
    if (side === "left") return { ...common, x: 0, y: (shaftD - doorWidth) / 2, width: doorThickness, depth: doorWidth };
    return { ...common, x: shaftW - doorThickness, y: (shaftD - doorWidth) / 2, width: doorThickness, depth: doorWidth };
  }));
  const doorMechanismParts: CadPart[] = [...carDoorParts, ...landingDoorParts].flatMap(parent => buildDoorMechanismParts(parent as DoorCadEnvelope, input) as CadPart[]);
  const cabinInteriorParts: CadPart[] = buildCabinInteriorParts({id:"car-main",x:carX,y:carY,z:carZ,width:carW,depth:carD,height:carHeight} as CabinCadEnvelope,input) as CadPart[];
  const parts: CadPart[] = [
    { id: "shaft-main", kind: "shaft", name: "Shaft envelope", x: 0, y: 0, z: -input.pitMm, width: shaftW, depth: shaftD, height: input.travelMm + input.pitMm + input.overheadMm, material: "boundary", editable: false },
    { id: "car-main", kind: "car", name: "Elevator car · " + (input.cabinFinish ?? "stainless") + " finish", x: carX, y: carY, z: carZ, width: carW, depth: carD, height: carHeight, material: "cabin-" + (input.cabinFinish ?? "stainless") + ";floor-" + (input.cabinFloorFinish ?? "vinyl"), editable: true },
    ...carDoorParts,
    ...landingDoorParts,
    ...doorMechanismParts,
    ...cabinInteriorParts,
    { id: "rail-left", kind: "guide-rail", name: "Guide rail L", x: carX - railOffset, y: carY + 45, z: 0, width: railWidth, depth: railDepth, height: input.travelMm, material: "not-selected", editable: true },
    { id: "rail-right", kind: "guide-rail", name: "Guide rail R", x: carX + carW + railOffset - railWidth, y: carY + 45, z: 0, width: railWidth, depth: railDepth, height: input.travelMm, material: "not-selected", editable: true },
    ...(input.drive === "traction" ? [{ id: "counterweight-main", kind: "counterweight" as const, name: "Counterweight envelope", x: counterweightCenterX - counterweightWidth / 2, y: carY + (carD - counterweightDepth) / 2, z: counterweightZ, width: counterweightWidth, depth: counterweightDepth, height: counterweightHeight, material: "not-selected", editable: true }] : []),
    { id: "buffer-car", kind: "buffer", name: "Car buffer set · contact datum " + (carBufferTopZ === undefined ? "unconfigured" : carBufferTopZ + " mm"), x: carBufferX - bufferWidth / 2, y: carBufferY - bufferDepth / 2, z: (carBufferTopZ ?? (-input.pitMm + bufferHeight)) - bufferHeight, width: bufferWidth, depth: bufferDepth, height: bufferHeight, material: carBufferTopZ === undefined ? "provisional-pit-floor-buffer-envelope" : "user-entered-buffer-contact-datum-unverified", editable: true },
    ...(input.drive === "traction" ? [{ id: "buffer-counterweight", kind: "buffer" as const, name: "Counterweight buffer set · contact datum " + (counterweightBufferTopZ === undefined ? "unconfigured" : counterweightBufferTopZ + " mm"), x: (input.counterweightBufferXmm ?? counterweightCenterX) - bufferWidth / 2, y: (input.counterweightBufferYmm ?? carY + (carD - bufferDepth) / 2 + bufferDepth / 2) - bufferDepth / 2, z: (counterweightBufferTopZ ?? (-input.pitMm + bufferHeight)) - bufferHeight, width: bufferWidth, depth: bufferDepth, height: bufferHeight, material: counterweightBufferTopZ === undefined ? "provisional-pit-floor-buffer-envelope" : "user-entered-buffer-contact-datum-unverified", editable: true }] : []),
    ...(input.drive === "traction" && machineRoomArrangement === "mr" ? [{ id: "machine-room-main", kind: "machine-room" as const, name: "Machine room envelope", x: 0, y: 0, z: input.travelMm + input.overheadMm, width: machineRoomWidth, depth: machineRoomDepth, height: machineRoomHeight, material: "architectural-envelope", editable: true }] : []),
    ...(input.drive === "traction" ? [{ id: "traction-machine-main", kind: "traction-machine" as const, name: tractionMachineCatalog ? `${tractionMachineCatalog.manufacturer} ${tractionMachineCatalog.designation} · published envelope` : "Traction machine · " + (input.tractionMachineType ?? "gearless"), x: machineX, y: machineY, z: machineZ, width: tractionMachineWidth, depth: tractionMachineDepth, height: tractionMachineHeight, material: tractionMachineCatalog ? "manufacturer-published-envelope-not-native-brep" : "manufacturer-not-selected-" + (input.tractionMachineType ?? "gearless"), editable: false, geometryStatus: "layout-envelope-unverified" as const, manufacturerReferenceId: tractionMachineCatalog?.id, sourceDocument: tractionMachineCatalog?.sourceDocument, sourceRevision: tractionMachineCatalog?.sourceRevision ?? undefined }] : []),
    ...(input.drive === "traction" && input.tractionSheaveDiameterMm && input.tractionSheaveDiameterMm > 0 ? [{ id: "traction-sheave-drive", kind: "traction-sheave" as const, name: "Drive sheave envelope", x: machineX + tractionMachineWidth / 2 - input.tractionSheaveDiameterMm / 2, y: machineY + tractionMachineDepth / 2 - tractionSheaveFaceWidth / 2, z: (machineRoomArrangement === "mr" ? input.travelMm + input.overheadMm + (machineRoomHeight - tractionMachineHeight) / 2 : input.travelMm + input.overheadMm - tractionMachineHeight) + tractionMachineHeight / 2 - input.tractionSheaveDiameterMm / 2, width: input.tractionSheaveDiameterMm, depth: tractionSheaveFaceWidth, height: input.tractionSheaveDiameterMm, material: "sheave-envelope-groove-unverified", editable: false }] : []),
    ...hydraulicCylinderParts,
    ...hydraulicFootplateParts,
    ...hydraulicSupportParts,
    ...hydraulicPowerUnitPart,
    ...maintenanceAccessParts,
    ...verticalAccessParts,
  ];
  const overallWidth = Math.max(shaftW, ...(machineRoomArrangement === "mr" && input.drive === "traction" ? [machineRoomWidth] : []), ...hydraulicPowerUnitPart.map(part=>part.x+part.width));
  const overallDepth = Math.max(shaftD, ...(machineRoomArrangement === "mr" && input.drive === "traction" ? [machineRoomDepth] : []), ...hydraulicPowerUnitPart.map(part=>part.y+part.depth));
  const overallHeight = input.travelMm + input.pitMm + input.overheadMm + (input.drive === "traction" && machineRoomArrangement === "mr" ? machineRoomHeight : 0);
  const paths: CadPath[] = [];
  let ropeLayout: LiftCadModel["ropeLayout"];
  if (input.drive === "traction" && (input.tractionSuspensionRatio === 1 || input.tractionSuspensionRatio === 2)) {
    const count = Number.isInteger(input.tractionRopeCount) && (input.tractionRopeCount || 0) > 0 ? input.tractionRopeCount as number : 0;
    const dia = input.tractionRopeDiameterMm && input.tractionRopeDiameterMm > 0 ? input.tractionRopeDiameterMm : 0;
    const sheaveDia = input.tractionSheaveDiameterMm && input.tractionSheaveDiameterMm > 0 ? input.tractionSheaveDiameterMm : 0;
    const ratio = input.tractionSuspensionRatio;
    const cw = parts.find(part => part.kind === "counterweight");
    const driveSheave = parts.find(part => part.kind === "traction-sheave");
    if (count > 0 && dia > 0 && sheaveDia > 0 && cw && driveSheave) {
      const radius = sheaveDia / 2;
      const spacingConfigured = Number.isFinite(input.tractionRopeSpacingMm) && (input.tractionRopeSpacingMm ?? 0) > 0;
      const ropeSpan = count > 1 ? (spacingConfigured ? input.tractionRopeSpacingMm as number : Math.max(dia * 2, 24)) : 0;
      const requiredFaceWidthMm = dia + Math.max(0, count - 1) * ropeSpan;
      ropeLayout = {
        centerSpacingMm: ropeSpan,
        minimumSurfaceGapMm: count > 1 ? ropeSpan - dia : 0,
        requiredFaceWidthMm,
        availableFaceWidthMm: input.tractionSheaveFaceWidthMm,
        fitsSheaveFace: input.tractionSheaveFaceWidthMm === undefined ? undefined : requiredFaceWidthMm <= input.tractionSheaveFaceWidthMm + EPSILON,
        spacingSource: spacingConfigured || count === 1 ? "configured" : "provisional-diameter-derived",
      };
      const anchorWidth = input.tractionRopeAnchorWidthMm;
      const anchorDepth = input.tractionRopeAnchorDepthMm;
      const anchorHeight = input.tractionRopeAnchorHeightMm;
      const anchorEnvelopeConfigured = [anchorWidth, anchorDepth, anchorHeight].every(value => value !== undefined && Number.isFinite(value) && value > 0);
      const addAnchorEnvelope = (id: string, name: string, point: Vec3, role: CadPart["anchorRole"], attachmentPartId: string) => {
        if (!anchorEnvelopeConfigured) return;
        parts.push({
          id, kind: "rope-anchor", name,
          x: point.x - (anchorWidth as number) / 2,
          y: point.y - (anchorDepth as number) / 2,
          z: point.z - (anchorHeight as number),
          width: anchorWidth as number, depth: anchorDepth as number, height: anchorHeight as number,
          material: "configurable-rope-anchor-envelope-hardware-details-unverified",
          editable: false, anchorRole: role, attachmentPartId,
        });
      };
      const machineCenterX = driveSheave.x + radius;
      const driveCenterZ = driveSheave.z + radius;
      const carAnchorZ = carZ + carHeight;
      const cwAnchorZ = counterweightZ + counterweightHeight;
      const cwCenterX = counterweightCenterX;
      if(ratio===2){
        const pulleyDepth=tractionSheaveFaceWidth;
        const movingRopeClearance=input.tractionRopeAnchorClearanceMm??0;
        const pulleyMountOffset=dia/2+movingRopeClearance;
        parts.push(
          {id:"traction-sheave-car",kind:"traction-sheave",name:"Car moving pulley envelope",x:carCenterX-radius,y:carCenterY-pulleyDepth/2,z:carAnchorZ+pulleyMountOffset,width:sheaveDia,depth:pulleyDepth,height:sheaveDia,material:"moving-pulley-envelope-groove-unverified",editable:false},
          {id:"traction-sheave-counterweight",kind:"traction-sheave",name:"Counterweight moving pulley envelope",x:cwCenterX-radius,y:cw.y+cw.depth/2-pulleyDepth/2,z:cwAnchorZ+pulleyMountOffset,width:sheaveDia,depth:pulleyDepth,height:sheaveDia,material:"moving-pulley-envelope-groove-unverified",editable:false}
        );
      }
      for(let index=0;index<count;index++){
        const offset=(index-(count-1)/2)*ropeSpan;
        // Groove and rope planes are separated by an explicit center-to-center spacing.
        const carXLine=carCenterX, cwXLine=cwCenterX, ropeY=carCenterY+offset;
        let points:Array<{x:number;y:number;z:number}>;
        let pulleyContactZones: NonNullable<CadPath["pulleyContactZones"]>;
        if(ratio===1){
          const drivePulleyCenter={x:machineCenterX,y:ropeY,z:driveCenterZ};
          const builtPath=buildPulleyRopePathWithContacts(
            {x:carXLine,y:ropeY,z:carAnchorZ},
            {x:cwXLine,y:ropeY,z:cwAnchorZ},
            [{center:drivePulleyCenter,radiusMm:radius}],
            {startBranch:-1,endBranch:1,tangentModes:[],tangentBranches:[],wrapDirections:[-1],arcSegments:24},
          );
          points=builtPath.points;
          pulleyContactZones=builtPath.pulleyContactRanges.map(range=>({
            ...range,bodyPartId:"traction-sheave-drive",center:drivePulleyCenter,radiusMm:radius,clearanceMm:0,
          }));
        } else {
          // 2:1 topology: fixed overhead dead-end -> car moving pulley ->
          // fixed drive sheave -> counterweight moving pulley -> fixed dead-end.
          const ceilingZ=input.travelMm+input.overheadMm;
          const movingRopeClearance=input.tractionRopeAnchorClearanceMm??0;
          const pulleyMountOffset=dia/2+movingRopeClearance;
          const carPulleyCenter={x:carXLine,y:ropeY,z:carAnchorZ+radius+pulleyMountOffset};
          const drivePulleyCenter={x:machineCenterX,y:ropeY,z:driveCenterZ};
          const cwPulleyCenter={x:cwXLine,y:ropeY,z:cwAnchorZ+radius+pulleyMountOffset};
          const pulleys=[
            {center:carPulleyCenter,radiusMm:radius},
            {center:drivePulleyCenter,radiusMm:radius},
            {center:cwPulleyCenter,radiusMm:radius},
          ];
          const builtPath=buildPulleyRopePathWithContacts(
            {x:carXLine-radius,y:ropeY,z:ceilingZ},
            {x:cwXLine+radius,y:ropeY,z:ceilingZ},
            pulleys,
            {
              startBranch:1,endBranch:-1,
              tangentModes:["internal","internal"],
              tangentBranches:[-1,1],
              wrapDirections:[-1,-1,-1],
              arcSegments:24,
            },
          );
          points=builtPath.points;
          const bodyPartIds=["traction-sheave-car","traction-sheave-drive","traction-sheave-counterweight"];
          const centers=[carPulleyCenter,drivePulleyCenter,cwPulleyCenter];
          pulleyContactZones=builtPath.pulleyContactRanges.map((range,index)=>({
            ...range,bodyPartId:bodyPartIds[index],center:centers[index],radiusMm:radius,
            clearanceMm:index===1?0:movingRopeClearance,
          }));
        }
        const startAnchorId=`traction-rope-anchor-${index+1}-start`;
        const endAnchorId=`traction-rope-anchor-${index+1}-end`;
        const startRole=ratio===1?"car-moving" as const:"fixed-overhead" as const;
        const endRole=ratio===1?"counterweight-moving" as const:"fixed-overhead" as const;
        addAnchorEnvelope(startAnchorId,`Rope ${index+1} ${startRole} termination envelope`,points[0],startRole,ratio===1?"car-main":"shaft-main");
        addAnchorEnvelope(endAnchorId,`Rope ${index+1} ${endRole} termination envelope`,points[points.length-1],endRole,ratio===1?"counterweight-main":"shaft-main");
        paths.push({
          id:`traction-rope-${index+1}`,kind:"traction-rope",ropeIndex:index+1,diameterMm:dia,points,
          material:"rope-specification-unverified",centerOffsetMm:offset,startAnchorId,endAnchorId,
          startAnchorRole:startRole,endAnchorRole:endRole,
          movingPulleyPartIds:ratio===2?["traction-sheave-car","traction-sheave-counterweight"]:[],
          pulleyContactZones,
        });
      }
    }
  }
  return { schemaVersion: 1, units: "mm", revision, parameters: { ...input, machineRoomArrangement }, parts, paths, ropeLayout, hydraulicJackGeometry, hydraulicPipeRoutes: [], hydraulicPortReferences: hydraulicJackGeometry?.ports ?? [], bounds: { width: overallWidth, depth: overallDepth, height: overallHeight } };
}

function cabinFinishColor(model: LiftCadModel): string {
  const colors: Record<NonNullable<LiftDesignInput["cabinFinish"]>, string> = { stainless: "#8f9da8", painted: "#31516b", mirror: "#b8d2df", glass: "#73aebf" };
  return colors[model.parameters.cabinFinish ?? "stainless"];
}

function svgFrame(content: string, title: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="820" viewBox="0 0 900 615"><rect width="900" height="615" fill="#101d2c"/><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#34475d" stroke-width=".7"/></pattern></defs><rect width="900" height="615" fill="url(#grid)"/><g font-family="Arial,sans-serif">${content}<text x="28" y="34" fill="#d7b76b" font-size="14" letter-spacing="2">ILIANA LIFT · ${title}</text><text x="28" y="590" fill="#9cabb9" font-size="10">PARAMETRIC MODEL · mm · NOT FOR CONSTRUCTION</text></g></svg>`;
}

export function renderCadPlan(model: LiftCadModel, dimensions = true, showCounterweight = true): string {
  const s = Math.min(470 / model.bounds.width, 390 / model.bounds.depth), ox = 210, oy = 105;
  const part = (id: string) => model.parts.find(p => p.id === id)!;
  const shaft = part("shaft-main"), car = part("car-main");
  const rect = (p: CadPart, fill: string, stroke: string, sw = 2) => `<rect x="${ox + p.x*s}" y="${oy + (model.bounds.depth-p.y-p.depth)*s}" width="${p.width*s}" height="${p.depth*s}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  let body = model.parts.filter(p => p.kind === "shaft").map(p => rect(p, "none", "#d7b76b", 4)).join("");
  model.parts.filter(p => p.kind === "car").forEach(p => { body += rect(p, cabinFinishColor(model), "#e8d39b", 3); });
  model.parts.filter(p => p.kind === "machine-room").forEach(p => { body += rect(p, "none", "#8ba6c2", 2); });
  model.parts.filter(p => p.kind === "traction-machine" || p.kind === "traction-sheave").forEach(p => { body += rect(p, "#b18a48", "#f0d48d", 2); });
  model.parts.filter(p => p.kind === "hydraulic-cylinder" || p.kind === "hydraulic-footplate" || p.kind === "hydraulic-power-unit").forEach(p => { body += rect(p, "#4b8c8a", "#b2e0d9", 2); });
  model.parts.filter(p => p.kind === "door" || p.kind === "landing-door").forEach(p => {
    const x = ox + p.x*s, y = oy + (model.bounds.depth-p.y-p.depth)*s;
    body += p.side === "left" || p.side === "right"
      ? `<path d="M${x} ${y}v${p.depth*s}" stroke="${p.kind==="landing-door"?"#8db6d8":"#f1c96e"}" stroke-width="5"/>`
      : `<path d="M${x} ${y}h${p.width*s}" stroke="${p.kind==="landing-door"?"#8db6d8":"#f1c96e"}" stroke-width="5"/>`;
  });
  model.parts.filter(p => p.kind === "guide-rail" || p.kind === "buffer").forEach(p => { body += rect(p, "#d7b76b", "#f5dfaa", 1); });
  if (showCounterweight) model.parts.filter(p => p.kind === "counterweight").forEach(p => { body += rect(p, "#9a8050", "#f0d48d", 2); });
  body += `<text x="${ox}" y="${oy-18}" fill="#d7b76b" font-size="12">SHAFT ${shaft.width} × ${shaft.depth} mm</text><text x="${ox+car.x*s}" y="${oy+(model.bounds.depth-car.y)*s+18}" fill="#fff" font-size="12">CAR ${car.width} × ${car.depth} mm</text>`;
  model.parts.filter(p => p.kind.startsWith("door-") || p.kind.startsWith("cabin-")).forEach(p => { body += rect(p, "none", "#8db6d8", 1); });
  if (dimensions) body += `<path d="M${ox} ${oy+model.bounds.depth*s+22}H${ox+shaft.width*s} M${ox} ${oy+model.bounds.depth*s+16}v12 M${ox+shaft.width*s} ${oy+model.bounds.depth*s+16}v12" stroke="#e6edf5"/><text x="${ox+shaft.width*s/2}" y="${oy+model.bounds.depth*s+42}" text-anchor="middle" fill="#e6edf5" font-size="11">${shaft.width} mm</text>`;
  return svgFrame(body, "2D PLAN");
}

export function renderCadElevation(model: LiftCadModel): string {
  const p = model.parameters, scale = Math.min(360 / Math.max(1, model.bounds.height), 1.1), x = 340, top = 100, w = 190, h = p.travelMm*scale;
  const car = model.parts.find(item => item.kind === "car")!;
  const cy = top + (p.travelMm-car.z-car.height)*scale;
  let body = `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="none" stroke="#d7b76b" stroke-width="4"/><rect x="${x+24}" y="${cy}" width="${w-48}" height="${Math.max(28,car.height*scale)}" fill="${cabinFinishColor(model)}" stroke="#e8d39b" stroke-width="3"/>`;
  const machineRoom = model.parts.find(item => item.kind === "machine-room");
  const tractionMachine = model.parts.find(item => item.kind === "traction-machine");
  if (machineRoom) body += `<rect x="${x}" y="${top-machineRoom.height*scale}" width="${w}" height="${machineRoom.height*scale}" fill="#24394d" stroke="#8ba6c2" stroke-width="3"/><text x="${x+8}" y="${top-machineRoom.height*scale+18}" fill="#dce4ec" font-size="10">MR MACHINE ROOM</text>`;
  if (tractionMachine) body += `<rect x="${x+45}" y="${machineRoom?top-machineRoom.height*scale+35:top-p.overheadMm*scale}" width="${w-90}" height="${Math.max(12,tractionMachine.height*scale)}" fill="#b18a48" stroke="#f0d48d" stroke-width="2"/>`;
  for(const part of model.parts.filter(item=>item.kind==="hydraulic-cylinder"||item.kind==="hydraulic-footplate"||item.kind==="hydraulic-power-unit")){
    const px=x+part.x*scale*.04,py=top+(p.travelMm-part.z-part.height)*scale,pw=Math.max(8,part.width*scale*.04),ph=Math.max(10,part.height*scale);
    body+=`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="#4b8c8a" stroke="#b2e0d9" stroke-width="2"/>`;
  }
  for(const path of model.paths||[]){const pts=path.points.map(pt=>`${x+pt.x*scale*.04},${top+(p.travelMm-pt.z)*scale}`);body+=`<polyline points="${pts.join(" ")}" fill="none" stroke="#f1d28a" stroke-width="2"/>`;}
  for (let i=0;i<p.floors;i++){const y=top+h-i/(p.floors-1)*h;body+=`<path d="M${x-75} ${y}H${x+w+75}" stroke="#8296aa"/><text x="${x-88}" y="${y+4}" fill="#dce4ec" font-size="11" text-anchor="end">${i+1}</text>`;if((p.entranceSides??["front"]).includes("front")||(p.entranceSides??["front"]).includes("rear"))body+=`<path d="M${x+24} ${y}h${w-48}" stroke="#8db6d8" stroke-width="2"/>`;}
  for(const part of model.parts.filter(item=>item.kind.startsWith("door-")||item.kind.startsWith("cabin-"))){
    const px=x+part.x*scale*.04,py=top+(p.travelMm-part.z-part.height)*scale,pw=Math.max(2,part.width*scale*.04),ph=Math.max(2,part.height*scale);
    body+=`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="none" stroke="#8db6d8" stroke-width="1"/>`;
  }
  body += `<text x="${x+w+24}" y="${top+18}" fill="#d7b76b" font-size="12">OH ${p.overheadMm} mm</text><text x="${x+w+24}" y="${top+h+18}" fill="#d7b76b" font-size="12">PIT ${p.pitMm} mm</text><text x="${x}" y="${top+h+55}" fill="#d7b76b" font-size="12">TRAVEL ${p.travelMm} mm</text>`;
  return svgFrame(body, "SHAFT ELEVATION");
}

export function renderCadIsometric(model: LiftCadModel): string {
  const s = Math.min(0.13, 420 / Math.max(model.bounds.width, model.bounds.depth, model.bounds.height)), ox = 390, oy = 445;
  const project = (x:number,y:number,z:number) => [ox+(x-y)*s*.72, oy-(x+y)*s*.36-z*s];
  const box = (p:CadPart, color:string) => { const a=project(p.x,p.y,p.z),b=project(p.x+p.width,p.y,p.z),c=project(p.x+p.width,p.y+p.depth,p.z),e=project(p.x,p.y,p.z+p.height),f=project(p.x+p.width,p.y,p.z+p.height),g=project(p.x+p.width,p.y+p.depth,p.z+p.height),h=project(p.x,p.y+p.depth,p.z+p.height); return `<g fill="${color}" fill-opacity=".22" stroke="#d7b76b" stroke-width="2"><path d="M${a}L${b}L${f}L${e}Z"/><path d="M${b}L${c}L${g}L${f}Z"/><path d="M${e}L${f}L${g}L${h}Z"/></g>`; };
  let body = model.parts.filter(p=>p.kind==="shaft").map(p=>box(p,"#647b91")).join("");
  body += model.parts.filter(p=>p.kind==="car").map(p=>box(p,cabinFinishColor(model))).join("");
  body += model.parts.filter(p=>p.kind.startsWith("cabin-")).map(p=>box(p,"#9ab5c8")).join("");
  body += model.parts.filter(p=>p.kind==="traction-sheave").map(p=>box(p,"#d1a34b")).join("");
  body += model.parts.filter(p=>p.kind==="hydraulic-cylinder"||p.kind==="hydraulic-power-unit").map(p=>box(p,"#4b8c8a")).join("");
  if(model.hydraulicJackGeometry){
    const jack=model.hydraulicJackGeometry;
    const base=jack.features.find(feature=>feature.kind==="foot-plate");
    if(base){
      const a=project(base.origin.x-150,base.origin.y-80,base.origin.z),b=project(base.origin.x+150,base.origin.y-80,base.origin.z),c=project(base.origin.x+150,base.origin.y+80,base.origin.z),d=project(base.origin.x-150,base.origin.y+80,base.origin.z);
      body+=`<polygon points="${[a,b,c,d].map(point=>point.join(",")).join(" ")}" fill="#6ba6a1" fill-opacity=".7" stroke="#d7f0e9" stroke-width="2"/>`;
      for(const hole of jack.features.filter(feature=>feature.kind==="mounting-hole"||feature.kind==="center-hole")){
        const point=project(hole.origin.x,hole.origin.y,hole.origin.z);
        body+=`<circle cx="${point[0]}" cy="${point[1]}" r="${Math.max(1.5,(hole.dimensions.diameterMm||22)*s*.36)}" fill="#101d2c" stroke="#d7f0e9" stroke-width="1"/>`;
      }
    }
    const shell=jack.features.find(feature=>feature.kind==="cylinder");
    const ram=jack.features.find(feature=>feature.kind==="ram");
    if(shell){
      const bottom=project(shell.origin.x,shell.origin.y,shell.origin.z),top=project(shell.origin.x,shell.origin.y,shell.origin.z+shell.dimensions.strokeMm);
      const radius=shell.dimensions.outerDiameterMm/2*s*.72;
      body+=`<path d="M${bottom[0]-radius} ${bottom[1]}L${top[0]-radius} ${top[1]} M${bottom[0]+radius} ${bottom[1]}L${top[0]+radius} ${top[1]}" stroke="#83c7bd" stroke-width="3"/>`;
    }
    if(ram){
      const point=project(ram.origin.x,ram.origin.y,ram.origin.z),radius=ram.dimensions.diameterMm/2*s*.72;
      body+=`<ellipse cx="${point[0]}" cy="${point[1]}" rx="${radius}" ry="${radius*.55}" fill="#b9d8d2" stroke="#e8f4ef"/>`;
    }
  }
  for(const path of model.paths||[]){const pts=path.points.map(pt=>project(pt.x,pt.y,pt.z));body+=`<polyline points="${pts.map(pt=>pt.join(",")).join(" ")}" fill="none" stroke="#f1d28a" stroke-width="2"/>`;}
  body += model.parts.filter(p=>p.kind==="door"||p.kind==="landing-door").map(p=>box(p,p.kind==="landing-door"?"#6b8da8":"#d7b76b")).join("");
  body += model.parts.filter(p=>p.kind.startsWith("door-")).map(p=>box(p,"#8db6d8")).join("");
  body += model.parts.filter(p=>p.kind==="counterweight"||p.kind==="guide-rail").map(p=>box(p,"#b78f3a")).join("");
  body += `<text x="28" y="70" fill="#e8d39b" font-size="12">${model.bounds.width} × ${model.bounds.depth} × ${model.bounds.height} mm</text>`;
  return svgFrame(body, "ISOMETRIC MODEL");
}

export function exportCadDxf(model: LiftCadModel): string {
  const lines = ["0","SECTION","2","HEADER","9","$INSUNITS","70","4","0","ENDSEC","0","SECTION","2","ENTITIES"];
  const addRect = (x:number,y:number,w:number,h:number,layer:string) => { const pts=[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]; for(let i=0;i<4;i++){lines.push("0","LINE","8",layer,"10",String(pts[i][0]),"20",String(pts[i][1]),"30","0","11",String(pts[i+1][0]),"21",String(pts[i+1][1]),"31","0");} };
  model.parts.forEach(p=>{ if(p.kind==="shaft") addRect(p.x,p.y,p.width,p.depth,"SHAFT"); else if(p.kind!=="buffer") addRect(p.x,p.y,p.width,p.depth,p.kind.toUpperCase()); });
  for(const path of model.paths||[])for(let i=0;i<path.points.length-1;i++){const a=path.points[i],b=path.points[i+1];lines.push("0","LINE","8","TRACTION_ROPE","10",String(a.x),"20",String(a.y),"30",String(a.z),"11",String(b.x),"21",String(b.y),"31",String(b.z));}
  lines.push("0","ENDSEC","0","EOF"); return lines.join("\n");
}
