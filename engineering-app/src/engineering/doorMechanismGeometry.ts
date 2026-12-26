import type { ElevatorEntranceSide, LiftDesignInput } from "./liftDesignEngine";
import { YARAN_DOOR_REFERENCE_CATALOG } from "./yaranDoorReferenceCatalog";
import { createDoorParametricBinding, type DoorParametricBinding } from "./doorFamilyParametrics";

export type DoorCadEnvelope = {
  id: string; kind: "door" | "landing-door"; name: string;
  x: number; y: number; z: number; width: number; depth: number; height: number;
  material: string; editable: boolean; side: ElevatorEntranceSide;
  doorOpening: NonNullable<LiftDesignInput["doorOpening"]>;
};
export type DoorCadComponent = {
  id: string; kind: "door-leaf" | "door-track" | "door-hanger" | "door-shoe" | "door-operator";
  name: string; x: number; y: number; z: number; width: number; depth: number; height: number;
  material: string; editable: boolean; side: ElevatorEntranceSide; doorOpening: NonNullable<LiftDesignInput["doorOpening"]>;
  doorAssemblyId: string; attachmentPartId: string; componentRole: string;
  motionAxis?: "x" | "y"; motionDirection?: -1 | 1; motionRatio?: number; motionTravelMm?: number; motionFraction?: number;
  geometryStatus: "layout-envelope-unverified";
  motionStatus: "unverified";
  parametricRelation: "family-derived-envelope" | "attached-to-leaf" | "assembly-reference";
  parametricBinding: DoorParametricBinding;
  manufacturerModelId?: string; manufacturerSeries?: string; manufacturerModel?: string;
};
function makeComponent(parent:DoorCadEnvelope,id:string,kind:DoorCadComponent["kind"],role:string,box:{x:number;y:number;z:number;width:number;depth:number;height:number},attachmentPartId=parent.id,datumWidthMm=parent.width,datumHeightMm:number|null=parent.height):DoorCadComponent{
  const partId=parent.id+"--"+id;
  return {id:partId,kind,name:parent.name+" · "+role,...box,material:"door-"+role+"-layout-envelope-unverified",editable:parent.editable,side:parent.side,doorOpening:parent.doorOpening,doorAssemblyId:parent.id,attachmentPartId,componentRole:role,geometryStatus:"layout-envelope-unverified",motionStatus:"unverified",parametricRelation:kind==="door-leaf"?"family-derived-envelope":kind==="door-hanger"||kind==="door-shoe"?"attached-to-leaf":"assembly-reference",parametricBinding:createDoorParametricBinding({assemblyId:parent.id,partId,componentKind:kind,componentRole:role,attachmentPartId,doorWidthMm:datumWidthMm,doorHeightMm:datumHeightMm})};
}
/** Produces family-derived layout envelopes only; motion laws and manufacturer profiles remain unverified. */
export function buildDoorMechanismParts(parent:DoorCadEnvelope,input:LiftDesignInput):DoorCadComponent[]{
  const thickness=Math.max(1,parent.side==="front"||parent.side==="rear"?parent.depth:parent.width);
  const horizontal=parent.side==="front"||parent.side==="rear";
  const openingLength=horizontal?parent.width:parent.depth;
  const selectedModelId=parent.kind==="landing-door"?input.yaranLandingDoorModelId:input.yaranCabinDoorModelId;
  const candidate=YARAN_DOOR_REFERENCE_CATALOG.find(item=>item.id===selectedModelId);
  const expectedLocation=parent.kind==="landing-door"?"landing":"cabin";
  const reference=candidate&&candidate.location===expectedLocation&&input.doorWidthMm>=candidate.openingWidthMm.min&&input.doorWidthMm<=candidate.openingWidthMm.max&&input.doorHeightMm!==undefined&&input.doorHeightMm>=candidate.openingHeightMm.min&&input.doorHeightMm<=candidate.openingHeightMm.max?candidate:undefined;
  const opening=reference?(reference.opening==="center-opening"?"center":"telescopic"):parent.doorOpening;
  // Manufacturer motion law is unavailable; generate only the closed-position reference envelope.
  const leafCount=reference?.panelCount??(opening==="center"||opening==="telescopic"?2:1);
  const leafWidth=opening==="telescopic"?openingLength:openingLength/leafCount;
  const parts:DoorCadComponent[]=[];
  for(let i=0;i<leafCount;i++){
    const centered=opening==="center";
    const shift=0;
    const leafBox=horizontal
      ? {x:parent.x+(centered?i*leafWidth:0)+shift,y:parent.y+(opening==="telescopic"?i*parent.depth/leafCount:0),z:parent.z,width:leafWidth,depth:parent.depth/(opening==="telescopic"?leafCount:1),height:parent.height}
      : {x:parent.x+(opening==="telescopic"?i*parent.width/leafCount:0),y:parent.y+(centered?i*leafWidth:0)+shift,z:parent.z,width:parent.width/(opening==="telescopic"?leafCount:1),depth:leafWidth,height:parent.height};
    const leafRole=opening==="telescopic"?"telescopic leaf "+(i+1)+" · motion ratio pending manufacturer":"leaf "+(i+1);
    const leafPartId=parent.id+"--leaf-"+(i+1);
    parts.push(makeComponent({...parent,doorOpening:opening},"leaf-"+(i+1),"door-leaf",leafRole,leafBox,parent.id,input.doorWidthMm,input.doorHeightMm??null));
    const componentSize=thickness;
    const hangerBox=horizontal
      ? {x:leafBox.x+leafBox.width/2-componentSize/2,y:leafBox.y,z:parent.z+parent.height-componentSize,width:componentSize,depth:leafBox.depth,height:componentSize}
      : {x:leafBox.x,y:leafBox.y+leafBox.depth/2-componentSize/2,z:parent.z+parent.height-componentSize,width:leafBox.width,depth:componentSize,height:componentSize};
    parts.push(makeComponent({...parent,doorOpening:opening},"hanger-"+(i+1),"door-hanger","hanger "+(i+1),hangerBox,leafPartId,input.doorWidthMm,input.doorHeightMm??null));
    const shoeBox=horizontal
      ? {x:leafBox.x+leafBox.width/2-componentSize/2,y:leafBox.y,z:parent.z,width:componentSize,depth:leafBox.depth,height:componentSize}
      : {x:leafBox.x,y:leafBox.y+leafBox.depth/2-componentSize/2,z:parent.z,width:leafBox.width,depth:componentSize,height:componentSize};
    parts.push(makeComponent({...parent,doorOpening:opening},"shoe-"+(i+1),"door-shoe","guide shoe "+(i+1),shoeBox,leafPartId,input.doorWidthMm,input.doorHeightMm??null));
  }
  const mechanismParent={...parent,doorOpening:opening};
  const trackHeight=thickness;
  const track={x:parent.x,y:parent.y,z:parent.z+parent.height-trackHeight,width:parent.width,depth:parent.depth,height:trackHeight};
  parts.push(makeComponent(mechanismParent,"track-top","door-track","upper track",track,parent.id,input.doorWidthMm,input.doorHeightMm??null));
  parts.push(makeComponent(mechanismParent,"track-bottom","door-track","lower guide track",{...track,z:parent.z},parent.id,input.doorWidthMm,input.doorHeightMm??null));
  const operator={x:parent.x+parent.width/2-thickness/2,y:parent.y+parent.depth/2-thickness/2,z:parent.z+parent.height,width:thickness,depth:thickness,height:thickness};
  parts.push(makeComponent(mechanismParent,"operator","door-operator","operator envelope",operator,parent.id,input.doorWidthMm,input.doorHeightMm??null));
  return parts.map(part=>reference?{...part,manufacturerModelId:reference.id,manufacturerSeries:reference.series,manufacturerModel:reference.model}:part);
}


export type CabinCadEnvelope = { id: string; x: number; y: number; z: number; width: number; depth: number; height: number };
export type CabinCadComponent = {
  id: string; kind: "cabin-floor" | "cabin-wall-panel" | "cabin-mirror" | "cabin-handrail" | "cabin-ceiling" | "cabin-light";
  name: string; x: number; y: number; z: number; width: number; depth: number; height: number;
  material: string; editable: boolean; attachmentPartId: string; componentRole: string;
  geometryStatus: "layout-envelope-unverified";
};
function cabinComponent(car:CabinCadEnvelope,id:string,kind:CabinCadComponent["kind"],role:string,box:{x:number;y:number;z:number;width:number;depth:number;height:number},material:string):CabinCadComponent{
  return {id:car.id+"--"+id,kind,name:"Cabin "+role,...box,material:material+"-layout-envelope-unverified",editable:true,attachmentPartId:car.id,componentRole:role,geometryStatus:"layout-envelope-unverified"};
}
/** Generates selectable interior component envelopes from central cabin parameters. Dimensions remain layout-only without a supplier drawing. */
export function buildCabinInteriorParts(car:CabinCadEnvelope,input:LiftDesignInput):CabinCadComponent[]{
  const panel=Math.max(1,input.doorThicknessMm||35);
  const floorZ=car.z+panel, ceilingZ=car.z+car.height-2*panel;
  const entrances=new Set(input.entranceSides||["front"]);
  const parts:CabinCadComponent[]=[
    cabinComponent(car,"floor","cabin-floor","floor",{x:car.x+panel,y:car.y+panel,z:floorZ,width:Math.max(1,car.width-2*panel),depth:Math.max(1,car.depth-2*panel),height:panel},"floor-"+(input.cabinFloorFinish||"vinyl")),
    cabinComponent(car,"ceiling","cabin-ceiling","ceiling",{x:car.x+panel,y:car.y+panel,z:ceilingZ,width:Math.max(1,car.width-2*panel),depth:Math.max(1,car.depth-2*panel),height:panel},"ceiling-finish"),
  ];
  const wallHeight=Math.max(1,car.height-4*panel),wallZ=car.z+2*panel;
  if(!entrances.has("rear"))parts.push(cabinComponent(car,"wall-rear","cabin-wall-panel","rear wall",{x:car.x+panel,y:car.y+panel,z:wallZ,width:Math.max(1,car.width-2*panel),depth:panel,height:wallHeight},"wall-"+(input.cabinFinish||"stainless")));
  if(!entrances.has("left"))parts.push(cabinComponent(car,"wall-left","cabin-wall-panel","left wall",{x:car.x+panel,y:car.y+2*panel,z:wallZ,width:panel,depth:Math.max(1,car.depth-4*panel),height:wallHeight},"wall-"+(input.cabinFinish||"stainless")));
  if(!entrances.has("right"))parts.push(cabinComponent(car,"wall-right","cabin-wall-panel","right wall",{x:car.x+car.width-2*panel,y:car.y+2*panel,z:wallZ,width:panel,depth:Math.max(1,car.depth-4*panel),height:wallHeight},"wall-"+(input.cabinFinish||"stainless")));
  if(!entrances.has("front"))parts.push(cabinComponent(car,"wall-front","cabin-wall-panel","front wall",{x:car.x+panel,y:car.y+car.depth-2*panel,z:wallZ,width:Math.max(1,car.width-2*panel),depth:panel,height:wallHeight},"wall-"+(input.cabinFinish||"stainless")));
  const mirrorSides=input.cabinMirrorSide==="full"?["rear","left","right"].filter(side=>!entrances.has(side as "rear"|"left"|"right")):input.cabinMirrorSide==="rear"&&!entrances.has("rear")?["rear"]:[];
  for(const side of mirrorSides){
    const box=side==="rear"?{x:car.x+2*panel,y:car.y+2*panel,z:wallZ,width:Math.max(1,car.width-4*panel),depth:Math.max(1,panel/4),height:wallHeight}
      :side==="left"?{x:car.x+2*panel,y:car.y+car.depth*.2,z:wallZ,width:Math.max(1,panel/4),depth:car.depth*.6,height:wallHeight}
      :{x:car.x+car.width-panel*2.25,y:car.y+car.depth*.2,z:wallZ,width:Math.max(1,panel/4),depth:car.depth*.6,height:wallHeight};
    parts.push(cabinComponent(car,"mirror-"+side,"cabin-mirror",side+" mirror",box,"mirror-"+(input.cabinFinish||"mirror")));
  }
  const railSides=input.cabinHandrailSides==="three"?["rear","left","right"]:input.cabinHandrailSides==="one"?[!entrances.has("rear")?"rear":!entrances.has("right")?"right":"left"]:[];
  for(const side of railSides){
    if(entrances.has(side as "rear"|"left"|"right"))continue;
    const bar=Math.max(1,panel/2),z=car.z+car.height*0.72;
    const box=side==="rear"?{x:car.x+car.width*.2,y:car.y+car.depth-2*panel-bar,z,width:car.width*.6,depth:bar,height:bar}
      :side==="left"?{x:car.x+2*panel,z,y:car.y+car.depth*.2,width:bar,depth:car.depth*.6,height:bar}
      :{x:car.x+car.width-2*panel-bar,y:car.y+car.depth*.2,z,width:bar,depth:car.depth*.6,height:bar};
    parts.push(cabinComponent(car,"handrail-"+side,"cabin-handrail",side+" handrail",box,"handrail-layout"));
  }
  if((input.cabinLighting??"standard")!=="standard"){
    const lightT=Math.max(1,panel/4);
    for(let i=0;i<2;i++)parts.push(cabinComponent(car,"light-"+(i+1),"cabin-light","ceiling light "+(i+1),{x:car.x+car.width*(.2+i*.4),y:car.y+car.depth*.25,z:ceilingZ,width:car.width*.2,depth:car.depth*.5,height:lightT},"lighting-"+(input.cabinLighting??"standard")));
  }
  return parts;
}
