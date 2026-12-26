import type { ElevatorEntranceSide, LiftDesignInput } from "./liftDesignEngine";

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
  motionAxis?: "x" | "y"; motionDirection?: -1 | 1; motionTravelMm?: number; motionFraction?: number;
  geometryStatus: "layout-envelope-unverified";
};
const validFraction=(value:number|undefined)=>Number.isFinite(value)?Math.max(0,Math.min(1,value as number)):0;
function makeComponent(parent:DoorCadEnvelope,id:string,kind:DoorCadComponent["kind"],role:string,box:{x:number;y:number;z:number;width:number;depth:number;height:number},motion?:Pick<DoorCadComponent,"motionAxis"|"motionDirection"|"motionTravelMm"|"motionFraction">):DoorCadComponent{
  return {id:parent.id+"--"+id,kind,name:parent.name+" · "+role,...box,material:"door-"+role+"-layout-envelope-unverified",editable:parent.editable,side:parent.side,doorOpening:parent.doorOpening,doorAssemblyId:parent.id,attachmentPartId:parent.id,componentRole:role,geometryStatus:"layout-envelope-unverified",...motion};
}
/** Produces explicit component envelopes and deterministic slide poses. These are not manufacturer-certified profiles. */
export function buildDoorMechanismParts(parent:DoorCadEnvelope,input:LiftDesignInput):DoorCadComponent[]{
  const thickness=Math.max(1,parent.side==="front"||parent.side==="rear"?parent.depth:parent.width);
  const horizontal=parent.side==="front"||parent.side==="rear";
  const axis=horizontal?"x":"y";
  const openingLength=horizontal?parent.width:parent.depth;
  const fraction=validFraction(input.doorOpeningFraction);
  const direction:1|-1=input.doorSlideDirection==="left"?-1:1;
  const opening=parent.doorOpening;
  const leafCount=opening==="center"?2:opening==="telescopic"?2:1;
  const leafWidth=openingLength/leafCount;
  const parts:DoorCadComponent[]=[];
  for(let i=0;i<leafCount;i++){
    const centered=opening==="center";
    const sign:1|-1=centered?(i===0?-1:1):direction;
    const travel=opening==="telescopic"?openingLength*(i+1)/leafCount:leafWidth;
    const shift=centered?sign*leafWidth*fraction:sign*travel*fraction;
    const leafBox=horizontal
      ? {x:parent.x+i*leafWidth+shift,y:parent.y,z:parent.z,width:leafWidth,depth:parent.depth,height:parent.height}
      : {x:parent.x,y:parent.y+i*leafWidth+shift,z:parent.z,width:parent.width,depth:leafWidth,height:parent.height};
    parts.push(makeComponent(parent,"leaf-"+(i+1),"door-leaf","leaf "+(i+1),leafBox,{motionAxis:axis,motionDirection:sign,motionTravelMm:travel,motionFraction:fraction}));
    const componentSize=thickness;
    const hangerBox=horizontal
      ? {x:leafBox.x+leafWidth/2-componentSize/2,y:parent.y,z:parent.z+parent.height-componentSize,width:componentSize,depth:parent.depth,height:componentSize}
      : {x:parent.x,y:leafBox.y+leafWidth/2-componentSize/2,z:parent.z+parent.height-componentSize,width:parent.width,depth:componentSize,height:componentSize};
    parts.push(makeComponent(parent,"hanger-"+(i+1),"door-hanger","hanger "+(i+1),hangerBox));
    const shoeBox=horizontal
      ? {x:leafBox.x+leafWidth/2-componentSize/2,y:parent.y,z:parent.z,width:componentSize,depth:parent.depth,height:componentSize}
      : {x:parent.x,y:leafBox.y+leafWidth/2-componentSize/2,z:parent.z,width:parent.width,depth:componentSize,height:componentSize};
    parts.push(makeComponent(parent,"shoe-"+(i+1),"door-shoe","guide shoe "+(i+1),shoeBox));
  }
  const trackHeight=thickness;
  const track={x:parent.x,y:parent.y,z:parent.z+parent.height-trackHeight,width:parent.width,depth:parent.depth,height:trackHeight};
  parts.push(makeComponent(parent,"track-top","door-track","upper track",track));
  parts.push(makeComponent(parent,"track-bottom","door-track","lower guide track",{...track,z:parent.z}));
  const operator={x:parent.x+parent.width/2-thickness/2,y:parent.y+parent.depth/2-thickness/2,z:parent.z+parent.height,width:thickness,depth:thickness,height:thickness};
  parts.push(makeComponent(parent,"operator","door-operator","operator envelope",operator));
  return parts;
}
