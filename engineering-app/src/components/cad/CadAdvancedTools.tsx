import React,{useEffect,useMemo,useRef,useState} from "react";
import * as THREE from "three";
import type {EngineeringPart} from "../helpers/engineeringProjectModel";
import type {CadAssembly,CadSketch,SketchConstraintKind,SketchEntity,CadJoint} from "../helpers/cadAdvanced";
import {buildCadAssemblyTreeRows} from "../helpers/cadAdvanced";
import {createCadId,detectOrientedBoxInterferences,translateEngineeringParts,moveAssemblyTree,solveSketchConstraints,validateCadAssemblies} from "../helpers/cadAdvanced";
import {exportCadSketchDxf} from "../helpers/cadInterchange";
import {OCCT_CAD_WORKER_URL} from "../helpers/occtRuntime";
import {resolvePersistentTopologyIndex} from "../../engineering/persistentTopology";
import {evaluateToleranceStack, type EngineeringToleranceStack} from "../../engineering/toleranceStack";
import {inspectOcctAssemblyInterferences} from "../../engineering/occtInterference";
import { useLanguage } from "../helpers/i18n";
import {validateClosedProfile,sketchEntityToProfile,sampleSketchEntity,validateCadJoints,evaluateCadJointTolerances,solveAssemblyKinematics,simulateAssemblyMotion,selectCadMotionFramesForExactCheck,motionInputToSolverValue,motionSolverValueToDisplay,type CadGeometryDefinition,type CadDimension,type CadMotionFrame,type CadMotionDriverSettings,type CadAssemblyToleranceSettings,DEFAULT_CAD_MOTION_SETTINGS,DEFAULT_CAD_ASSEMBLY_TOLERANCES} from "../helpers/cadKernel";

type Props={
 parts:EngineeringPart[];assemblies:CadAssembly[];sketches:CadSketch[];joints:CadJoint[];toleranceStacks:EngineeringToleranceStack[];onToleranceStacksChange:(stacks:EngineeringToleranceStack[])=>void;
 onPartsChange:(parts:EngineeringPart[])=>void;onMotionPreview:(parts:EngineeringPart[]|null)=>void;projectRevision:number;onAssembliesChange:(items:CadAssembly[])=>void;
 onSketchesChange:(items:CadSketch[])=>void;onJointsChange:(items:CadJoint[])=>void;
 motionSettings?:CadMotionDriverSettings;onMotionSettingsChange?:(settings:CadMotionDriverSettings)=>void;
 toleranceSettings?:CadAssemblyToleranceSettings;onToleranceSettingsChange?:(settings:CadAssemblyToleranceSettings)=>void;
 onCreateSolid:(definition:CadGeometryDefinition,name:string)=>void;
 onCreateOcctSolid:(definition:CadGeometryDefinition,name:string,result:NonNullable<EngineeringPart["occtMesh"]>)=>void;
 onCreateOcctPart:(name:string,result:NonNullable<EngineeringPart["occtMesh"]>,sourcePartIds?:string[],feature?:{workerType:string;parameters:Record<string,unknown>;sourceSketchId?:string})=>void;
};
type OcctWorkerResult = {
 positions?: ArrayLike<number>; normals?: ArrayLike<number>; indices?: ArrayLike<number>;
 brep?: string; volumeMm3?: number; faceGroups?: ArrayLike<number>; faceGroupsIndexed?: ArrayLike<number>;
 topologyIdentity?: NonNullable<EngineeringPart["occtMesh"]>["topologyIdentity"];
 topologyEvolution?: NonNullable<EngineeringPart["occtMesh"]>["topologyEvolution"];
 topology?: { faces?: number; edges?: number; vertices?: number }; valid?: boolean;
 surfaceAreaMm2?: number; centerOfMass?: { x?: number; y?: number; z?: number } | number[];
 results?: Array<{ firstId: string; secondId: string; overlapVolumeMm3?: number; minimumDistanceMm?: number; distanceToleranceMm?: number; contactDimension?: string; kind: string; message?: string; topology?: Record<string, number> }>;
 checkedPairs?: number;
 minimumDistanceMm?: number; distanceToleranceMm?: number; contactDimension?: string;
};
const relations:Array<{value:SketchConstraintKind;label:string}>=[
 {value:"horizontal",label:"افقی"},{value:"vertical",label:"عمودی"},{value:"parallel",label:"موازی"},{value:"perpendicular",label:"عمود"},
 {value:"coincident",label:"هم‌مکان"},{value:"equal",label:"هم‌اندازه"},{value:"equal-radius",label:"شعاع برابر"},{value:"concentric",label:"هم‌مرکز"},{value:"tangent",label:"مماس"},
 {value:"distance",label:"طول / فاصله"},{value:"radius",label:"شعاع اصلی"},{value:"minor-radius",label:"شعاع فرعی بیضی"},{value:"ellipse-ratio",label:"نسبت بیضی"},{value:"angle",label:"زاویه"},{value:"horizontal-distance",label:"فاصله افقی"},{value:"vertical-distance",label:"فاصله عمودی"},{value:"midpoint",label:"نقطه میانی"},{value:"point-on-line",label:"نقطه روی خط"},{value:"point-on-curve",label:"نقطه روی منحنی"},{value:"point-on-circle",label:"نقطه روی دایره"},{value:"point-on-ellipse",label:"نقطه روی بیضی"},{value:"point-distance",label:"فاصله دو نقطه"},{value:"x-distance",label:"فاصله افقی دو نقطه"},{value:"y-distance",label:"فاصله عمودی دو نقطه"},{value:"fixed",label:"قفل هندسه"},{value:"lock-point",label:"قفل نقطه"}
];
export default function CadAdvancedTools({parts,assemblies,sketches,joints,toleranceStacks,onToleranceStacksChange,onPartsChange,onMotionPreview,projectRevision,onAssembliesChange,onSketchesChange,onJointsChange,motionSettings,onMotionSettingsChange,toleranceSettings,onToleranceSettingsChange,onCreateSolid,onCreateOcctSolid,onCreateOcctPart}:Props){
 const { tr, direction } = useLanguage();
 const [selectedToleranceStackId,setSelectedToleranceStackId]=useState("");
 useEffect(()=>{setMotionPlaying(false);setMotionFrames([]);setMotionFrameIndex(0);setMotionBaselineParts(null);setExactMotionResults([]);onMotionPreview(null);},[projectRevision,onMotionPreview]);
 const projectRevisionRef=useRef(projectRevision);
 projectRevisionRef.current=projectRevision;
 const [selected,setSelected]=useState<string[]>([]),[name,setName]=useState(tr("مونتاژ جدید")),[delta,setDelta]=useState({x:0,y:0,z:0}),[parentAssemblyId,setParentAssemblyId]=useState("");
 const [jointKind,setJointKind]=useState<CadJoint["kind"]>("fixed"),[jointValue,setJointValue]=useState(0),[jointSecondaryValue,setJointSecondaryValue]=useState(0),[jointTertiaryValue,setJointTertiaryValue]=useState(0),[jointRatio,setJointRatio]=useState(1),[jointPitchMm,setJointPitchMm]=useState(10),[jointLinearToleranceMm,setJointLinearToleranceMm]=useState(0.1),[jointAngularToleranceDeg,setJointAngularToleranceDeg]=useState(0.1),[edgeModifierValue,setEdgeModifierValue]=useState(2),[shellFaceIndex,setShellFaceIndex]=useState(0),[edgeIndex,setEdgeIndex]=useState(-1),[selectedFacePersistentId,setSelectedFacePersistentId]=useState(""),[selectedEdgePersistentId,setSelectedEdgePersistentId]=useState(""),[topologyReport,setTopologyReport]=useState<OcctWorkerResult | null>(null),[materialDensity,setMaterialDensity]=useState(7850),[patternCount,setPatternCount]=useState(3),[patternSpacing,setPatternSpacing]=useState(100),[patternAxis,setPatternAxis]=useState<"x"|"y"|"z">("x"),[patternAngleDeg,setPatternAngleDeg]=useState(360),[loftSketchIds,setLoftSketchIds]=useState<string[]>([]),[loftRuled,setLoftRuled]=useState(false),[sweepPathText,setSweepPathText]=useState("[{\"x\":0,\"y\":0,\"z\":0},{\"x\":0,\"y\":0,\"z\":500},{\"x\":250,\"y\":0,\"z\":750}]"),[sweepPathSketchId,setSweepPathSketchId]=useState(""),[primitiveSize,setPrimitiveSize]=useState({width:100,depth:100,height:100,radius:50}),[primitiveType,setPrimitiveType]=useState<"box"|"cylinder">("box"),[offsetDistance,setOffsetDistance]=useState(2),[transformOperation,setTransformOperation]=useState<"translate"|"rotate"|"mirror"|"scale">("translate"),[transformValue,setTransformValue]=useState(100),[transformAxis,setTransformAxis]=useState<"x"|"y"|"z">("x");
 const [kinematicMode,setKinematicMode]=useState<"spatial"|"planar">(motionSettings?.mode??DEFAULT_CAD_MOTION_SETTINGS.mode);
 const [jointAxis,setJointAxis]=useState<"x"|"y"|"z">("x"),[jointChildOffset,setJointChildOffset]=useState({x:0,y:0,z:0});
  const [motionJointId,setMotionJointId]=useState(motionSettings?.driverJointId??DEFAULT_CAD_MOTION_SETTINGS.driverJointId);const [motionFrom,setMotionFrom]=useState(motionSettings?.from??DEFAULT_CAD_MOTION_SETTINGS.from),[motionTo,setMotionTo]=useState(motionSettings?.to??DEFAULT_CAD_MOTION_SETTINGS.to),[motionSteps,setMotionSteps]=useState(motionSettings?.frameCount??DEFAULT_CAD_MOTION_SETTINGS.frameCount),[motionFrames,setMotionFrames]=useState<CadMotionFrame[]>([]),[motionFrameIndex,setMotionFrameIndex]=useState(0),[motionBaselineParts,setMotionBaselineParts]=useState<EngineeringPart[]|null>(null),[motionPlaying,setMotionPlaying]=useState(false);
 const [activeId,setActiveId]=useState(sketches[0]?.id||""),[sketchName,setSketchName]=useState(tr("اسکچ جدید")),[sketchPlane,setSketchPlane]=useState<"XY"|"XZ"|"YZ">("XY"),[mode,setMode]=useState<"polyline"|"circle"|"ellipse"|"arc"|"spline">("polyline"),[radius,setRadius]=useState(100),[ellipseMinorRadius,setEllipseMinorRadius]=useState(60),[dimensionMm,setDimensionMm]=useState(250),[dimensionKind,setDimensionKind]=useState<CadDimension["kind"]>("length");
 const [arcStartDeg,setArcStartDeg]=useState(0),[arcEndDeg,setArcEndDeg]=useState(180),[splineControlText,setSplineControlText]=useState("[]");
 const selectedTopologyPart=parts.find(part=>part.id===selected[0]&&Boolean(part.occtMesh?.brep));
 const persistentEdgeNames=selectedTopologyPart?.occtMesh?.topologyIdentity?.persistentNames?.edges||[];
 const persistentFaceNames=selectedTopologyPart?.occtMesh?.topologyIdentity?.persistentNames?.faces||[];
 const [constraintSegmentIndex,setConstraintSegmentIndex]=useState(0),[constraintSecondSegmentIndex,setConstraintSecondSegmentIndex]=useState(0),[constraintPointIndex,setConstraintPointIndex]=useState(0),[constraintSecondPointIndex,setConstraintSecondPointIndex]=useState(0),[constraintFirstEntityId,setConstraintFirstEntityId]=useState(""),[constraintSecondEntityId,setConstraintSecondEntityId]=useState("");
 const [sketchPickMode,setSketchPickMode]=useState<"point-1"|"point-2"|"segment-1"|"segment-2"|null>(null),[pickedPointOne,setPickedPointOne]=useState<{entityId:string;index:number;x:number;y:number}|null>(null),[pickedPointTwo,setPickedPointTwo]=useState<{entityId:string;index:number;x:number;y:number}|null>(null),[pickedSegmentOne,setPickedSegmentOne]=useState<{entityId:string;index:number;start:{x:number;y:number};end:{x:number;y:number}}|null>(null),[pickedSegmentTwo,setPickedSegmentTwo]=useState<{entityId:string;index:number;start:{x:number;y:number};end:{x:number;y:number}}|null>(null);
 const [solidOperation,setSolidOperation]=useState<"extrude"|"revolve">("extrude"),[solidDepth,setSolidDepth]=useState(100),[revolveAngleDeg,setRevolveAngleDeg]=useState(360),[solidName,setSolidName]=useState(tr("قطعه ساخته‌شده از اسکچ"));
 const [occtBusy,setOcctBusy]=useState(false),[occtMessage,setOcctMessage]=useState("");
 const [exactInterferenceResults,setExactInterferenceResults]=useState<Array<{firstId:string;secondId:string;overlapVolumeMm3?:number;minimumDistanceMm?:number;distanceToleranceMm?:number;contactDimension?:string;kind:string;message?:string;topology?:Record<string,number>}>>([]);
 const [exactMotionResults,setExactMotionResults]=useState<Array<{frameIndex:number;driverValue:number;checkedPairs:number;unverifiedPartIds:string[];results:Array<{firstId:string;secondId:string;kind:string;minimumDistanceMm?:number;overlapVolumeMm3?:number;contactDimension?:string;message?:string}>}>>([]);
 const [meshBroadphaseMm,setMeshBroadphaseMm]=useState(toleranceSettings?.meshBroadphaseMm??DEFAULT_CAD_ASSEMBLY_TOLERANCES.meshBroadphaseMm),[occtDistanceMm,setOcctDistanceMm]=useState(toleranceSettings?.occtDistanceMm??DEFAULT_CAD_ASSEMBLY_TOLERANCES.occtDistanceMm),[occtVolumeMm3,setOcctVolumeMm3]=useState(toleranceSettings?.occtVolumeMm3??DEFAULT_CAD_ASSEMBLY_TOLERANCES.occtVolumeMm3),[exactMotionSamples,setExactMotionSamples]=useState(toleranceSettings?.exactMotionSamples??DEFAULT_CAD_ASSEMBLY_TOLERANCES.exactMotionSamples);
 const [holeDiameter,setHoleDiameter]=useState(12),[holeDepth,setHoleDepth]=useState(100),[holeAxis,setHoleAxis]=useState<"x"|"y"|"z">("z"),[holeOrigin,setHoleOrigin]=useState({x:0,y:0,z:0}),[counterboreDiameter,setCounterboreDiameter]=useState(0),[counterboreDepth,setCounterboreDepth]=useState(5);
 const activeToleranceStack=toleranceStacks.find(stack=>stack.id===selectedToleranceStackId)||toleranceStacks[0];
 const toleranceStackResult=useMemo(()=>{if(!activeToleranceStack)return null;try{return evaluateToleranceStack(activeToleranceStack.dimensions);}catch(error){return {error:error instanceof Error?error.message:"زنجیره تلرانس نامعتبر است."};}},[activeToleranceStack]);
 const createToleranceStack=()=>{const id=createCadId();setSelectedToleranceStackId(id);onToleranceStacksChange([...toleranceStacks,{id,name:"زنجیره تلرانس جدید",dimensions:[{id:createCadId(),label:"بعد اول",nominalMm:100,lowerDeviationMm:-0.1,upperDeviationMm:0.1,direction:1,verified:false}]}]);};
 const updateToleranceStack=(patch:Partial<EngineeringToleranceStack>)=>{if(!activeToleranceStack)return;onToleranceStacksChange(toleranceStacks.map(stack=>stack.id===activeToleranceStack.id?{...stack,...patch}:stack));};
 const updateToleranceDimension=(dimensionId:string,patch:Partial<EngineeringToleranceStack["dimensions"][number]>)=>{if(!activeToleranceStack)return;updateToleranceStack({dimensions:activeToleranceStack.dimensions.map(dimension=>dimension.id===dimensionId?{...dimension,...patch}:dimension)});};
 const collisions=useMemo(()=>detectOrientedBoxInterferences(parts,meshBroadphaseMm),[parts,meshBroadphaseMm]),jointIssues=useMemo(()=>validateCadJoints(parts,joints),[parts,joints]),assemblyIssues=useMemo(()=>validateCadAssemblies(parts,assemblies),[parts,assemblies]),kinematicSolve=useMemo(()=>solveAssemblyKinematics(parts,joints,undefined,{mode:kinematicMode}),[parts,joints,kinematicMode]),kinematic=kinematicSolve.status,jointToleranceResults=useMemo(()=>evaluateCadJointTolerances(kinematicSolve.parts,joints),[kinematicSolve.parts,joints]),active=sketches.find(s=>s.id===activeId);
 useEffect(()=>{if(!motionSettings)return;setMotionJointId(motionSettings.driverJointId);setMotionFrom(motionSettings.from);setMotionTo(motionSettings.to);setMotionSteps(motionSettings.frameCount);setKinematicMode(motionSettings.mode);},[motionSettings]);
 useEffect(()=>{if(!toleranceSettings)return;setMeshBroadphaseMm(toleranceSettings.meshBroadphaseMm);setOcctDistanceMm(toleranceSettings.occtDistanceMm);setOcctVolumeMm3(toleranceSettings.occtVolumeMm3);setExactMotionSamples(toleranceSettings.exactMotionSamples);},[toleranceSettings]);
 useEffect(()=>{if(!motionPlaying||!motionFrames.length)return;const timer=window.setInterval(()=>setMotionFrameIndex(index=>Math.min(index+1,motionFrames.length-1)),1000/24);return()=>window.clearInterval(timer);},[motionPlaying,motionFrames.length]);
 useEffect(()=>{if(!motionFrames.length)return;const frame=motionFrames[motionFrameIndex];if(frame)onMotionPreview(frame.parts);},[motionFrameIndex,motionFrames,onMotionPreview]);
 useEffect(()=>{if(motionPlaying&&motionFrames.length>0&&motionFrameIndex>=motionFrames.length-1)setMotionPlaying(false);},[motionPlaying,motionFrameIndex,motionFrames.length]);
 useEffect(()=>{if(motionPlaying&&motionFrames[motionFrameIndex]?.status.motionFrameState!=="solved")setMotionPlaying(false);},[motionPlaying,motionFrameIndex,motionFrames]);
 const updateMotionSettings=(patch:Partial<CadMotionDriverSettings>)=>{const next={driverJointId:motionJointId,from:motionFrom,to:motionTo,frameCount:motionSteps,mode:kinematicMode,...patch};setMotionJointId(next.driverJointId);setMotionFrom(next.from);setMotionTo(next.to);setMotionSteps(next.frameCount);setKinematicMode(next.mode);onMotionSettingsChange?.(next);};
 const updateToleranceSettings=(patch:Partial<CadAssemblyToleranceSettings>)=>{const next={meshBroadphaseMm,occtDistanceMm,occtVolumeMm3,exactMotionSamples,...patch};setMeshBroadphaseMm(next.meshBroadphaseMm);setOcctDistanceMm(next.occtDistanceMm);setOcctVolumeMm3(next.occtVolumeMm3);setExactMotionSamples(next.exactMotionSamples);onToleranceSettingsChange?.(next);};
 const motionDriverJoint=joints.find(joint=>joint.id===motionJointId);
 const motionDriverAngular=motionDriverJoint?.kind==="revolute"||motionDriverJoint?.kind==="screw";
 const assemblyTreeRows=useMemo(()=>buildCadAssemblyTreeRows(assemblies),[assemblies]);
 const assignedAssemblyPartIds=useMemo(()=>new Set(assemblies.flatMap(assembly=>assembly.partIds)),[assemblies]);
 const unassignedAssemblyParts=parts.filter(part=>!assignedAssemblyPartIds.has(part.id));
 const constraintFirstEntity=active?.entities.find(entity=>entity.id===constraintFirstEntityId)||active?.entities[active.entities.length-1];
 const constraintSecondEntity=active?.entities.find(entity=>entity.id===constraintSecondEntityId&&entity.id!==constraintFirstEntity?.id)||active?.entities.find(entity=>entity.id!==constraintFirstEntity?.id);
 const makeOcctSolid=async()=>{
  if(!active)return;
  const requestRevision=projectRevisionRef.current;
  const closed=[...active.entities].filter(e=>e.closed);
  if(!closed.length){setOcctMessage(tr("حداقل یک پروفیل بسته برای ساخت حجم لازم است."));return;}
   if(solidOperation==="revolve"&&(!Number.isFinite(revolveAngleDeg)||revolveAngleDeg<=0||revolveAngleDeg>360)){setOcctMessage(tr("زاویه دوران باید بیشتر از صفر و حداکثر ۳۶۰ درجه باشد."));return;}
  const area=(e:SketchEntity)=>{const pts=sampleSketchEntity(e,96);return Math.abs(pts.reduce((sum,p,i)=>{const n=pts[(i+1)%pts.length];return sum+p.x*n.y-n.x*p.y;},0)/2);};
  const target=[...closed].sort((a,b)=>area(b)-area(a))[0];
  const profileOf=(entity:SketchEntity)=>sampleSketchEntity(entity,96);
  const profileLoops=closed.map(profileOf);
  setOcctBusy(true);setOcctMessage(tr("در حال آماده‌سازی موتور دقیق OCCT…"));
  let worker:Worker|undefined,blobUrl:string|undefined;
  try{
   const workerUrl=OCCT_CAD_WORKER_URL;
   const response=await fetch(workerUrl);
   if(!response.ok)throw new Error(tr("دریافت Worker موتور OCCT ناموفق بود."));
   const source=await response.text();
   blobUrl=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
   worker=new Worker(blobUrl,{type:"module"});
   const currentWorker=worker,currentBlobUrl=blobUrl;
   await new Promise<void>((resolve,reject)=>{
    const cleanup=()=>{currentWorker.terminate();URL.revokeObjectURL(currentBlobUrl);};
    currentWorker.onmessage=(event:MessageEvent)=>{
     const data=event.data;
     if(data?.type==="occt-solid-error"){cleanup();reject(new Error(data.message||"خطای OCCT"));return;}
     if(data?.type==="occt-solid-result"){
      if(projectRevisionRef.current!==requestRevision){cleanup();reject(new Error("نسخه پروژه هنگام ساخت حجم تغییر کرد؛ خروجی منسوخ اعمال نشد."));return;}
      cleanup();
      const plane=active.plane;
      const axis=plane==="XY"?{point:{x:0,y:0,z:0},direction:{x:0,y:1,z:0}}:{point:{x:0,y:0,z:0},direction:{x:0,y:0,z:1}};
      const definition:CadGeometryDefinition={kind:solidOperation,plane,profile:profileOf(target),profileLoops,revolveAngleDeg:solidOperation==="revolve"?revolveAngleDeg:undefined,revolveAxis:solidOperation==="revolve"?axis:undefined,depthMm:solidDepth,segments:64,sourceSketchId:active.id};
      onCreateOcctSolid(definition,solidName,{
       positions:Array.from(data.positions as Float32Array),normals:Array.from(data.normals as Float32Array),indices:Array.from(data.indices as Uint32Array),brep:String(data.brep),volumeMm3:Number(data.volumeMm3),faceGroups:data.faceGroups?Array.from(data.faceGroups as Int32Array):undefined,faceGroupsIndexed:data.faceGroupsIndexed?Array.from(data.faceGroupsIndexed as Int32Array):undefined,topologyIdentity:data.topologyIdentity,topologyEvolution:data.topologyEvolution
      });
      setOcctMessage(`حجم دقیق OCCT با ${profileLoops.length-1} حلقه داخلی ساخته شد · ${Number(data.volumeMm3).toLocaleString("fa-IR")} mm³`);
      resolve();
     }
    };
    currentWorker.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||"خطای Worker OCCT"));};
    currentWorker.postMessage({type:"build-sketch-solid",sketch:active,operation:solidOperation,depthMm:solidDepth,revolveAngleDeg});
   });
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{worker?.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl);setOcctBusy(false);}
 };
 const makeLoftOperation=async()=>{
  const requestRevision=projectRevisionRef.current;
  const sections=loftSketchIds.map(id=>sketches.find(s=>s.id===id)).filter((s):s is CadSketch=>Boolean(s));
  if(sections.length<2){setOcctMessage(tr("برای Loft حداقل دو اسکچ مقطع انتخاب کنید."));return;}
  if(sections.some(s=>!s.entities.some(e=>e.closed))){setOcctMessage(tr("هر اسکچ انتخاب‌شده برای Loft باید یک پروفیل بسته داشته باشد."));return;}
  setOcctBusy(true);setOcctMessage(tr("در حال ساخت Loft دقیق با OCCT…"));
  let worker:Worker|undefined,blobUrl:string|undefined;
  try{
   const workerUrl=OCCT_CAD_WORKER_URL;
   const response=await fetch(workerUrl);if(!response.ok)throw new Error(tr("دریافت Worker عملیات Loft ناموفق بود."));
   const source=await response.text();blobUrl=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));worker=new Worker(blobUrl,{type:"module"});
   const current=worker,currentUrl=blobUrl;
   await new Promise<void>((resolve,reject)=>{
    const cleanup=()=>{current.terminate();URL.revokeObjectURL(currentUrl);};
    current.onmessage=(event:MessageEvent)=>{
     const data=event.data;
     if(data?.type==="occt-solid-error"){cleanup();reject(new Error(data.message||"خطای Loft OCCT"));return;}
     if(data?.type==="occt-loft-result"){
      if(projectRevisionRef.current!==requestRevision){cleanup();reject(new Error("نسخه پروژه هنگام ساخت Loft تغییر کرد؛ خروجی منسوخ اعمال نشد."));return;}
      cleanup();
      onCreateOcctPart("حجم Loft · "+sections.length+" مقطع",{
       positions:Array.from(data.positions as Float32Array),normals:Array.from(data.normals as Float32Array),indices:Array.from(data.indices as Uint32Array),brep:String(data.brep),volumeMm3:Number(data.volumeMm3),faceGroups:data.faceGroups?Array.from(data.faceGroups as Int32Array):undefined,faceGroupsIndexed:data.faceGroupsIndexed?Array.from(data.faceGroupsIndexed as Int32Array):undefined,topologyIdentity:data.topologyIdentity,topologyEvolution:data.topologyEvolution
      },[],{workerType:"loft-solid",parameters:{sectionSketchIds:loftSketchIds,ruled:loftRuled}});
      setOcctMessage("حجم Loft دقیق ساخته شد · "+sections.length+" مقطع · حجم "+Number(data.volumeMm3).toLocaleString("fa-IR")+" mm³");resolve();
     }
    };
    current.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||"خطای Worker OCCT"));};
    current.postMessage({type:"loft-solid",sections,ruled:loftRuled});
   });
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{worker?.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl);setOcctBusy(false);}
 };
 const makePatternOperation=async(operation:"linear"|"circular")=>{
  const requestRevision=projectRevisionRef.current;
  const selectedSolids=selected.map(id=>parts.find(p=>p.id===id)).filter((p):p is EngineeringPart=>Boolean(p?.occtMesh?.brep));
  if(selectedSolids.length!==1){setOcctMessage(tr("برای الگو، دقیقاً یک قطعه ساخته‌شده با OCCT را انتخاب کنید."));return;}
  setOcctBusy(true);setOcctMessage(tr("در حال تولید الگوی دقیق در OCCT…"));
  let worker:Worker|undefined,blobUrl:string|undefined;
  try{
   const workerUrl=OCCT_CAD_WORKER_URL;
   const response=await fetch(workerUrl);if(!response.ok)throw new Error(tr("دریافت Worker الگوی قطعات ناموفق بود."));
   const source=await response.text();blobUrl=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));worker=new Worker(blobUrl,{type:"module"});
   const current=worker,currentUrl=blobUrl;
   await new Promise<void>((resolve,reject)=>{
    const cleanup=()=>{current.terminate();URL.revokeObjectURL(currentUrl);};
    current.onmessage=(event:MessageEvent)=>{
     const data=event.data;
     if(data?.type==="occt-solid-error"){cleanup();reject(new Error(data.message||"خطای الگوی OCCT"));return;}
     if(data?.type==="occt-pattern-result"){
      if(projectRevisionRef.current!==requestRevision){cleanup();reject(new Error("نسخه پروژه هنگام ساخت Pattern تغییر کرد؛ خروجی منسوخ اعمال نشد."));return;}
      cleanup();
      onCreateOcctPart("الگوی "+(operation==="linear"?"خطی":"دایره‌ای")+" · "+patternCount+" نمونه",{
       positions:Array.from(data.positions as Float32Array),normals:Array.from(data.normals as Float32Array),indices:Array.from(data.indices as Uint32Array),brep:String(data.brep),volumeMm3:Number(data.volumeMm3),faceGroups:data.faceGroups?Array.from(data.faceGroups as Int32Array):undefined,faceGroupsIndexed:data.faceGroupsIndexed?Array.from(data.faceGroupsIndexed as Int32Array):undefined,topologyIdentity:data.topologyIdentity,topologyEvolution:data.topologyEvolution
      },[selectedSolids[0].id],{workerType:"pattern-solid",parameters:{operation,axis:patternAxis,count:patternCount,spacing:patternSpacing,angleDeg:patternAngleDeg}});
      setOcctMessage("الگوی دقیق OCCT ساخته شد · "+patternCount+" نمونه · حجم "+Number(data.volumeMm3).toLocaleString("fa-IR")+" mm³");resolve();
     }
    };
    current.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||"خطای Worker OCCT"));};
    current.postMessage({type:"pattern-solid",operation,axis:patternAxis,count:patternCount,spacing:patternSpacing,angleDeg:patternAngleDeg,brep:selectedSolids[0].occtMesh!.brep,sourcePartIds:selectedSolids.map(p=>p.id)});
   });
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{worker?.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl);setOcctBusy(false);}
 };
 const makeShellOperation=async()=>{
  const requestRevision=projectRevisionRef.current;
  const selectedSolids=selected.map(id=>parts.find(p=>p.id===id)).filter((p):p is EngineeringPart=>Boolean(p?.occtMesh?.brep));
  if(selectedSolids.length!==1){setOcctMessage(tr("برای پوسته‌سازی، دقیقاً یک قطعه ساخته‌شده با OCCT را انتخاب کنید."));return;}
  const resolvedFaceIndex=persistentFaceNames.length>0?(selectedFacePersistentId?resolvePersistentTopologyIndex(selectedSolids[0].occtMesh?.topologyIdentity,"face",selectedFacePersistentId):undefined):shellFaceIndex;
  if(resolvedFaceIndex===undefined){setOcctMessage("شناسه پایدار سطح انتخاب‌شده دیگر معتبر نیست؛ سطح را دوباره انتخاب کنید.");return;}
  setOcctBusy(true);setOcctMessage(tr("در حال ایجاد پوسته توخالی با OCCT…"));
  let worker:Worker|undefined,blobUrl:string|undefined;
  try{
   const workerUrl=OCCT_CAD_WORKER_URL;
   const response=await fetch(workerUrl);if(!response.ok)throw new Error(tr("دریافت Worker پوسته‌سازی ناموفق بود."));
   const source=await response.text();blobUrl=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));worker=new Worker(blobUrl,{type:"module"});
   const current=worker,currentUrl=blobUrl;
   await new Promise<void>((resolve,reject)=>{
    const cleanup=()=>{current.terminate();URL.revokeObjectURL(currentUrl);};
    current.onmessage=(event:MessageEvent)=>{
     const data=event.data;
     if(data?.type==="occt-solid-error"){cleanup();reject(new Error(data.message||"خطای پوسته‌سازی OCCT"));return;}
     if(data?.type==="occt-modifier-result"){
      if(projectRevisionRef.current!==requestRevision){cleanup();reject(new Error("نسخه پروژه هنگام Shell تغییر کرد؛ خروجی منسوخ اعمال نشد."));return;}
      cleanup();
      onCreateOcctPart("پوسته توخالی",{
       positions:Array.from(data.positions as Float32Array),normals:Array.from(data.normals as Float32Array),indices:Array.from(data.indices as Uint32Array),brep:String(data.brep),volumeMm3:Number(data.volumeMm3),faceGroups:data.faceGroups?Array.from(data.faceGroups as Int32Array):undefined,faceGroupsIndexed:data.faceGroupsIndexed?Array.from(data.faceGroupsIndexed as Int32Array):undefined,topologyIdentity:data.topologyIdentity,topologyEvolution:data.topologyEvolution
      },[selectedSolids[0].id],{workerType:"shell-solid",parameters:{faceIndex:resolvedFaceIndex,facePersistentId:selectedFacePersistentId||undefined,thickness:edgeModifierValue}});
      setOcctMessage("پوسته توخالی ساخته شد · حجم "+Number(data.volumeMm3).toLocaleString("fa-IR")+" mm³");resolve();
     }
    };
    current.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||"خطای Worker OCCT"));};
    current.postMessage({type:"shell-solid",faceIndex:resolvedFaceIndex,thickness:edgeModifierValue,brep:selectedSolids[0].occtMesh!.brep,sourcePartIds:[selectedSolids[0].id]});
   });
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{worker?.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl);setOcctBusy(false);}
 };
 const makeEdgeModifier=async(operation:"fillet"|"chamfer")=>{
  const requestRevision=projectRevisionRef.current;
  const selectedSolids=selected.map(id=>parts.find(p=>p.id===id)).filter((p):p is EngineeringPart=>Boolean(p?.occtMesh?.brep));
  if(selectedSolids.length!==1){setOcctMessage(tr("برای فیلتِر یا پخ، دقیقاً یک قطعه ساخته‌شده با OCCT را انتخاب کنید."));return;}
  const resolvedEdgeIndex=selectedEdgePersistentId?resolvePersistentTopologyIndex(selectedSolids[0].occtMesh?.topologyIdentity,"edge",selectedEdgePersistentId):undefined;
  if(selectedEdgePersistentId&&resolvedEdgeIndex===undefined){setOcctMessage("شناسه پایدار یال انتخاب‌شده دیگر معتبر نیست؛ یال را دوباره انتخاب کنید.");return;}
  const resolvedEdgeIndices=selectedEdgePersistentId?[resolvedEdgeIndex as number]:edgeIndex>=0?[edgeIndex]:undefined;
  setOcctBusy(true);setOcctMessage(tr("در حال اجرای عملیات لبه در OCCT…"));
  let worker:Worker|undefined,blobUrl:string|undefined;
  try{
   const workerUrl=OCCT_CAD_WORKER_URL;
   const response=await fetch(workerUrl);if(!response.ok)throw new Error(tr("دریافت Worker عملیات لبه ناموفق بود."));
   const source=await response.text();blobUrl=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));worker=new Worker(blobUrl,{type:"module"});
   const current=worker,currentUrl=blobUrl;
   await new Promise<void>((resolve,reject)=>{
    const cleanup=()=>{current.terminate();URL.revokeObjectURL(currentUrl);};
    current.onmessage=(event:MessageEvent)=>{
     const data=event.data;
     if(data?.type==="occt-solid-error"){cleanup();reject(new Error(data.message||"خطای عملیات لبه OCCT"));return;}
     if(data?.type==="occt-modifier-result"){
      if(projectRevisionRef.current!==requestRevision){cleanup();reject(new Error("نسخه پروژه هنگام Fillet/Chamfer تغییر کرد؛ خروجی منسوخ اعمال نشد."));return;}
      cleanup();
      onCreateOcctPart("قطعه "+(operation==="fillet"?"لبه‌گرد":"پخ‌خورده"),{
       positions:Array.from(data.positions as Float32Array),normals:Array.from(data.normals as Float32Array),indices:Array.from(data.indices as Uint32Array),brep:String(data.brep),volumeMm3:Number(data.volumeMm3),faceGroups:data.faceGroups?Array.from(data.faceGroups as Int32Array):undefined,faceGroupsIndexed:data.faceGroupsIndexed?Array.from(data.faceGroupsIndexed as Int32Array):undefined,topologyIdentity:data.topologyIdentity,topologyEvolution:data.topologyEvolution
      },[selectedSolids[0].id],{workerType:"edge-modifier",parameters:{operation,value:edgeModifierValue,edgeIndices:resolvedEdgeIndices,edgePersistentId:selectedEdgePersistentId||undefined}});
      setOcctMessage("عملیات "+(operation==="fillet"?"Fillet":"Chamfer")+" در OCCT انجام شد · حجم "+Number(data.volumeMm3).toLocaleString("fa-IR")+" mm³");resolve();
     }
    };
    current.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||"خطای Worker OCCT"));};
    current.postMessage({type:"edge-modifier",operation,value:edgeModifierValue,edgeIndices:resolvedEdgeIndices,brep:selectedSolids[0].occtMesh!.brep,sourcePartIds:[selectedSolids[0].id]});
   });
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{worker?.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl);setOcctBusy(false);}
 };
 const runOcctFeature=async(payload:Record<string,unknown>,resultType:string,partName:string)=>{
  const requestRevision=projectRevisionRef.current;
  setOcctBusy(true);setOcctMessage(tr("در حال اجرای عملیات دقیق OCCT…"));
  let worker:Worker|undefined,blobUrl:string|undefined;
  try{
   const url=OCCT_CAD_WORKER_URL;
   const response=await fetch(url);if(!response.ok)throw new Error(tr("دریافت موتور OCCT ناموفق بود."));
   blobUrl=URL.createObjectURL(new Blob([await response.text()],{type:"text/javascript"}));worker=new Worker(blobUrl,{type:"module"});
   const current=worker,currentUrl=blobUrl;
   const data=await new Promise<OcctWorkerResult>((resolve,reject)=>{
    const cleanup=()=>{current.terminate();URL.revokeObjectURL(currentUrl);};
    current.onmessage=(event:MessageEvent)=>{if(event.data?.type==="occt-solid-error"){cleanup();reject(new Error(event.data.message||"خطای OCCT"));}else if(event.data?.type===resultType){cleanup();resolve(event.data);}};
    current.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||"خطای Worker OCCT"));};
    current.postMessage(payload);
   });
   if(projectRevisionRef.current!==requestRevision)throw new Error("نسخه پروژه هنگام اجرای عملیات OCCT تغییر کرد؛ خروجی منسوخ اعمال نشد.");
   onCreateOcctPart(partName,{positions:Array.from(data.positions as Float32Array),normals:Array.from(data.normals as Float32Array),indices:Array.from(data.indices as Uint32Array),brep:String(data.brep),volumeMm3:Number(data.volumeMm3),faceGroups:data.faceGroups?Array.from(data.faceGroups as Int32Array):undefined,faceGroupsIndexed:data.faceGroupsIndexed?Array.from(data.faceGroupsIndexed as Int32Array):undefined,topologyIdentity:data.topologyIdentity,topologyEvolution:data.topologyEvolution},Array.isArray(payload.sourcePartIds)?payload.sourcePartIds as string[]:[],{workerType:String(payload.type),parameters:Object.fromEntries(Object.entries(payload).filter(([key])=>!["type","brep","firstBrep","secondBrep","sourcePartIds"].includes(key))),sourceSketchId:typeof payload.sourceSketchId==="string"?payload.sourceSketchId:undefined});
   setOcctMessage(partName+" ساخته شد · حجم "+Number(data.volumeMm3).toLocaleString("fa-IR")+" mm³");
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{worker?.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl);setOcctBusy(false);}
 };
 const makeSweepOperation=async()=>{
  if(!active){setOcctMessage(tr("ابتدا اسکچ مقطع Sweep را انتخاب کنید."));return;}
  const profileEntity=[...active.entities].reverse().find(e=>e.closed);
  if(!profileEntity){setOcctMessage(tr("اسکچ مقطع باید بسته باشد."));return;}
  try{const pathSketch=sweepPathSketchId?sketches.find(item=>item.id===sweepPathSketchId):undefined;const pathEntity=pathSketch?[...pathSketch.entities].reverse().find(entity=>entity.kind==="polyline"&&!entity.closed&&entity.points.length>=2):undefined;if(sweepPathSketchId&&!pathEntity)throw new Error(tr("اسکچ مسیر انتخاب‌شده باید حداقل یک مسیر باز با دو نقطه داشته باشد."));const path=pathEntity?undefined:JSON.parse(sweepPathText);if(!pathEntity&&(!Array.isArray(path)||path.length<2))throw new Error(tr("مسیر باید آرایه‌ای از حداقل دو نقطه سه‌بعدی باشد."));await runOcctFeature({type:"sweep-solid",profile:profileEntity,profilePlane:active.plane,profileOffsetMm:active.offsetMm||0,path,pathSketchId:pathEntity?pathSketch?.id:undefined,pathEntityId:pathEntity?.id,sourceSketchId:active.id,sourcePartIds:[]},"occt-sweep-result","حجم Sweep");}catch(error){setOcctMessage(error instanceof Error?error.message:"مسیر Sweep معتبر نیست.");}
 };
 const makePrimitiveOperation=()=>runOcctFeature({type:"primitive-solid",primitive:primitiveType,parameters:{...primitiveSize,origin:{x:0,y:0,z:0}}},"occt-primitive-result",primitiveType==="box"?"حجم مکعب‌مستطیل دقیق":"حجم استوانه دقیق");
 const makeHoleOperation=()=>{
  const part=parts.find(p=>p.id===selected[0]);
  if(selected.length!==1||!part?.occtMesh?.brep){setOcctMessage(tr("برای سوراخ‌کاری دقیق یک قطعه OCCT را انتخاب کنید."));return;}
  if(counterboreDiameter>0&&counterboreDiameter<=holeDiameter){setOcctMessage(tr("قطر خزینه باید از قطر سوراخ اصلی بیشتر باشد."));return;}
  return runOcctFeature({type:"hole-solid",brep:part.occtMesh.brep,diameter:holeDiameter,depth:holeDepth,axis:holeAxis,origin:holeOrigin,counterboreDiameter,counterboreDepth,sourcePartIds:[part.id]},"occt-modifier-result","قطعه سوراخ‌کاری‌شده");
 };
 const makeOffsetOperation=()=>{
  const part=parts.find(p=>p.id===selected[0]);if(selected.length!==1||!part?.occtMesh?.brep){setOcctMessage(tr("برای Offset یک قطعه OCCT را انتخاب کنید."));return;}
  return runOcctFeature({type:"offset-solid",brep:part.occtMesh.brep,distance:offsetDistance},"occt-modifier-result","قطعه Offset شده");
 };
 const makeTransformOperation=()=>{
  const part=parts.find(p=>p.id===selected[0]);if(selected.length!==1||!part?.occtMesh?.brep){setOcctMessage(tr("برای تبدیل هندسی یک قطعه OCCT را انتخاب کنید."));return;}
  const axis=transformAxis==="x"?{x:1,y:0,z:0}:transformAxis==="y"?{x:0,y:1,z:0}:{x:0,y:0,z:1};
  const parameters=transformOperation==="translate"?{x:transformAxis==="x"?transformValue:0,y:transformAxis==="y"?transformValue:0,z:transformAxis==="z"?transformValue:0}:transformOperation==="rotate"?{axis,angleDeg:transformValue}:transformOperation==="mirror"?{point:{x:0,y:0,z:0},normal:axis}:{center:{x:0,y:0,z:0},factor:Math.max(.001,transformValue/100)};
  return runOcctFeature({type:"transform-solid",operation:transformOperation,parameters,brep:part.occtMesh.brep,sourcePartIds:[part.id]},"occt-transform-result","قطعه تبدیل‌شده");
 };
 const inspectSelectedTopology=async()=>{
  const part=parts.find(p=>p.id===selected[0]);if(selected.length!==1||!part?.occtMesh?.brep){setOcctMessage(tr("برای تحلیل توپولوژی یک قطعه OCCT را انتخاب کنید."));return;}
  setOcctBusy(true);setOcctMessage(tr("در حال استخراج توپولوژی دقیق OCCT…"));
  let worker:Worker|undefined,blobUrl:string|undefined;
  try{
   const url=OCCT_CAD_WORKER_URL;
   const response=await fetch(url);if(!response.ok)throw new Error(tr("دریافت Worker توپولوژی ناموفق بود."));
   blobUrl=URL.createObjectURL(new Blob([await response.text()],{type:"text/javascript"}));worker=new Worker(blobUrl,{type:"module"});
   const current=worker,currentUrl=blobUrl;
   const result=await new Promise<OcctWorkerResult>((resolve,reject)=>{
    const cleanup=()=>{current.terminate();URL.revokeObjectURL(currentUrl);};
    current.onmessage=(event:MessageEvent)=>{if(event.data?.type==="occt-solid-error"){cleanup();reject(new Error(event.data.message||"خطای توپولوژی"));}else if(event.data?.type==="occt-inspect-result"){cleanup();resolve(event.data);}};
    current.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||"خطای Worker"));};
    current.postMessage({type:"inspect-brep",brep:part.occtMesh!.brep});
   });
   setTopologyReport(result);setOcctMessage("توپولوژی قطعه استخراج شد · "+(result.topology?.faces||0)+" سطح · "+(result.topology?.edges||0)+" یال · اعتبار "+(result.valid?"تأیید OCCT":"نامعتبر"));
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{worker?.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl);setOcctBusy(false);}
 };
 const makeBooleanOperation=async(operation:"cut"|"fuse"|"common")=>{
  const selectedSolids=selected.map(id=>parts.find(p=>p.id===id)).filter((p):p is EngineeringPart=>Boolean(p?.occtMesh?.brep));
  if(selectedSolids.length!==2){setOcctMessage(tr("برای عملیات بولی دقیق، دقیقاً دو قطعه ساخته‌شده با OCCT را انتخاب کنید."));return;}
  setOcctBusy(true);setOcctMessage(tr("در حال اجرای عملیات بولی دقیق در OCCT…"));
  let worker:Worker|undefined,blobUrl:string|undefined;
  try{
   const workerUrl=OCCT_CAD_WORKER_URL;
   const response=await fetch(workerUrl);if(!response.ok)throw new Error(tr("دریافت Worker عملیات بولی ناموفق بود."));
   const source=await response.text();blobUrl=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));worker=new Worker(blobUrl,{type:"module"});
   const current=worker,currentUrl=blobUrl;
   await new Promise<void>((resolve,reject)=>{
    const cleanup=()=>{current.terminate();URL.revokeObjectURL(currentUrl);};
    current.onmessage=(event:MessageEvent)=>{
     const data=event.data;
     if(data?.type==="occt-solid-error"){cleanup();reject(new Error(data.message||"خطای عملیات بولی OCCT"));return;}
     if(data?.type==="occt-boolean-result"){
      cleanup();
      onCreateOcctPart("نتیجه بولی "+(operation==="cut"?"تفریق":operation==="fuse"?"اتحاد":"اشتراک"),{
       positions:Array.from(data.positions as Float32Array),normals:Array.from(data.normals as Float32Array),indices:Array.from(data.indices as Uint32Array),brep:String(data.brep),volumeMm3:Number(data.volumeMm3),faceGroups:data.faceGroups?Array.from(data.faceGroups as Int32Array):undefined,faceGroupsIndexed:data.faceGroupsIndexed?Array.from(data.faceGroupsIndexed as Int32Array):undefined,topologyIdentity:data.topologyIdentity,topologyEvolution:data.topologyEvolution
      },selectedSolids.map(p=>p.id),{workerType:"boolean-op",parameters:{operation}});
      setOcctMessage("عملیات بولی دقیق OCCT انجام شد · حجم "+Number(data.volumeMm3).toLocaleString("fa-IR")+" mm³");resolve();
     }
    };
    current.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||"خطای Worker OCCT"));};
    current.postMessage({type:"boolean-op",operation,firstBrep:selectedSolids[0].occtMesh!.brep,secondBrep:selectedSolids[1].occtMesh!.brep,sourcePartIds:selectedSolids.map(p=>p.id)});
   });
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{worker?.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl);setOcctBusy(false);}
 };
 const createAssembly=()=>{if(selected.length>1)onAssembliesChange([...assemblies,{id:createCadId(),name:name.trim()||"مونتاژ جدید",partIds:selected,...(parentAssemblyId?{parentAssemblyId}:{})}]);};
 const createSketch=()=>{const item:CadSketch={id:createCadId(),name:sketchName.trim()||"اسکچ جدید",plane:sketchPlane,offsetMm:0,entities:[],constraints:[]};onSketchesChange([...sketches,item]);setActiveId(item.id);};
 const draw=(e:React.MouseEvent<SVGSVGElement>)=>{
  if(!active)return;const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*600,y=(e.clientY-r.top)/r.height*360;
  if(sketchPickMode){
   const pointMode=sketchPickMode.startsWith("point");
   if(pointMode){
    const candidates=active.entities.flatMap(entity=>{
     if(entity.kind==="arc"){
      const sampled=sampleSketchEntity(entity,128);
      return sampled.length?[{entityId:entity.id,index:0,point:sampled[0]},{entityId:entity.id,index:1,point:sampled[sampled.length-1]}]:[];
     }
     return entity.points.map((point,index)=>({entityId:entity.id,index,point}));
    });
    const nearest=candidates.map(candidate=>({...candidate,distance:Math.hypot(candidate.point.x-x,candidate.point.y-y)})).sort((a,b)=>a.distance-b.distance)[0];
    if(!nearest||nearest.distance>18){setOcctMessage(tr("برای انتخاب نقطه، نزدیک یکی از نقاط قابل انتخاب کلیک کنید."));return;}
    const picked={entityId:nearest.entityId,index:nearest.index,x:nearest.point.x,y:nearest.point.y};
    if(sketchPickMode==="point-1"){setPickedPointOne(picked);setConstraintFirstEntityId(picked.entityId);setConstraintPointIndex(picked.index);}
    else{setPickedPointTwo(picked);setConstraintSecondEntityId(picked.entityId);setConstraintSecondPointIndex(picked.index);}
   }else{
    const candidates=active.entities.flatMap(entity=>{
     if(entity.kind!=="polyline"&&entity.kind!=="arc"&&entity.kind!=="spline")return [];
     const points=sampleSketchEntity(entity,128),count=entity.kind==="polyline"?Math.max(0,points.length-1)+(entity.closed&&points.length>2?1:0):Math.max(0,points.length-1);
     return Array.from({length:count},(_,index)=>{
      const start=points[index],end=points[(index+1)%points.length],dx=end.x-start.x,dy=end.y-start.y,length=dx*dx+dy*dy;
      const ratio=length>1e-12?Math.max(0,Math.min(1,((x-start.x)*dx+(y-start.y)*dy)/length)):0;
      const px=start.x+ratio*dx,py=start.y+ratio*dy;
      return {entityId:entity.id,index,start,end,distance:Math.hypot(px-x,py-y)};
     });
    });
    const nearest=candidates.sort((a,b)=>a.distance-b.distance)[0];
    if(!nearest||nearest.distance>12){setOcctMessage(tr("برای انتخاب قطعه، نزدیک یکی از خطوط یا منحنی‌های قابل انتخاب کلیک کنید."));return;}
    const picked={entityId:nearest.entityId,index:nearest.index,start:nearest.start,end:nearest.end};
    if(sketchPickMode==="segment-1"){setPickedSegmentOne(picked);setConstraintFirstEntityId(picked.entityId);setConstraintSegmentIndex(picked.index);}
    else{setPickedSegmentTwo(picked);setConstraintSecondEntityId(picked.entityId);setConstraintSecondSegmentIndex(picked.index);}
   }
   setSketchPickMode(null);setOcctMessage(tr("انتخاب هندسه ثبت شد."));return;
  }
  if(mode==="circle"){
   const entity:SketchEntity={id:createCadId(),kind:"circle",points:[{x,y}],radius:Math.max(1,radius),dimensionMm:radius,closed:true};
   onSketchesChange(sketches.map(s=>s.id===active.id?{...s,entities:[...s.entities,entity]}:s));return;
  }
  const previous=active.entities.find(v=>v.kind==="polyline"&&!v.closed);
  const entities=previous?active.entities.map(v=>v.id===previous.id?{...v,points:[...v.points,{x,y}],dimensionMm}:v):[...active.entities,{id:createCadId(),kind:"polyline" as const,dimensionMm,points:[{x,y}],closed:false}];
  onSketchesChange(sketches.map(s=>s.id===active.id?{...s,entities}:s));
 };
 const updateDrivingDimension=(id:string,value:number)=>{
  if(!active||!Number.isFinite(value)||value<=0)return;
  const dimensions=(active.dimensions||[]).map(d=>d.id===id?{...d,value}:d);
  onSketchesChange(sketches.map(s=>s.id===active.id?solveSketchConstraints({...s,dimensions}):s));
 };
 const removeDrivingDimension=(id:string)=>{
  if(!active)return;
  const dimensions=(active.dimensions||[]).filter(d=>d.id!==id);
  onSketchesChange(sketches.map(s=>s.id===active.id?solveSketchConstraints({...s,dimensions}):s));
 };
 const addArcEntity=()=>{if(!active)return;const entity:SketchEntity={id:createCadId(),kind:"arc",points:[{x:300,y:180}],radius:Math.max(1,radius),startAngleRad:arcStartDeg*Math.PI/180,endAngleRad:arcEndDeg*Math.PI/180,closed:false};onSketchesChange(sketches.map(s=>s.id===active.id?{...s,entities:[...s.entities,entity]}:s));};
 const addSplineEntity=()=>{if(!active)return;try{
  const parsed=JSON.parse(splineControlText),definition=Array.isArray(parsed)?{points:parsed}:parsed;
  const points=definition?.points;
  const degree=Math.floor(Number(definition?.degree??Math.min(3,Math.max(1,(Array.isArray(points)?points.length:2)-1))));
  if(!Array.isArray(points)||points.length<2||points.some(point=>!Number.isFinite(Number(point?.x))||!Number.isFinite(Number(point?.y)))||!Number.isInteger(degree)||degree<1||degree>=points.length)throw new Error();
  const weights=definition.weights===undefined?undefined:definition.weights;
  const knots=definition.knots===undefined?undefined:definition.knots;
  if(weights!==undefined&&(!Array.isArray(weights)||weights.length!==points.length||weights.some((weight:number)=>!Number.isFinite(Number(weight))||Number(weight)<=0)))throw new Error();
  if(knots!==undefined&&(!Array.isArray(knots)||knots.length!==points.length+degree+1||knots.some((knot:number)=>!Number.isFinite(Number(knot)))||knots.some((knot:number,index:number)=>index>0&&Number(knot)<Number(knots[index-1]))||!(Number(knots[degree])<Number(knots[points.length]))))throw new Error();
  if(weights&& !knots)throw new Error();
  const entity:SketchEntity={id:createCadId(),kind:"spline",points:points.map((point:{x:number;y:number})=>({x:Number(point.x),y:Number(point.y)})),degree,weights:weights?.map(Number),knots:knots?.map(Number),closed:false};
  onSketchesChange(sketches.map(s=>s.id===active.id?{...s,entities:[...s.entities,entity]}:s));
 }catch{setOcctMessage(tr("Spline ساده را به‌صورت آرایه نقاط یا NURBS را به‌صورت شیء شامل points، degree، knots و weights وارد کنید؛ تعداد و ترتیب گره‌ها و وزن‌ها باید معتبر باشد."));}};
 const addDrivingDimension=()=>{
  if(!active)return;
  const needsSegments=dimensionKind==="angle",needsPoints=["distance","horizontal-distance","vertical-distance"].includes(dimensionKind);
  const target=needsSegments?active.entities.find(entity=>entity.id===pickedSegmentOne?.entityId):needsPoints?active.entities.find(entity=>entity.id===pickedPointOne?.entityId):constraintFirstEntity;
  if(!target)return;
  if(needsSegments&&(!pickedSegmentOne||!pickedSegmentTwo)){setOcctMessage(tr("برای اندازه زاویه‌ای، دو قطعه خط را مستقیماً از صفحه انتخاب کنید."));return;}
  if(needsPoints&&(!pickedPointOne||!pickedPointTwo)){setOcctMessage(tr("برای اندازه فاصله، دو نقطه را مستقیماً از صفحه انتخاب کنید."));return;}
  if(dimensionKind==="length"&&!["polyline","arc","spline"].includes(target.kind))return;
  if((dimensionKind==="radius"||dimensionKind==="diameter")&&!["circle","ellipse","arc"].includes(target.kind))return;
  const dimension:CadDimension={id:createCadId(),entityId:target.id,kind:dimensionKind,value:Math.max(0.001,dimensionMm),driving:true,
   ...(dimensionKind==="length"&&target.kind==="polyline"&&pickedSegmentOne?.entityId===target.id?{segmentIndex:pickedSegmentOne.index}:{}),
   ...(needsSegments?{segmentIndex:pickedSegmentOne!.index,secondEntityId:pickedSegmentTwo!.entityId,secondSegmentIndex:pickedSegmentTwo!.index}:{}),
   ...(needsPoints?{pointIndex:pickedPointOne!.index,secondEntityId:pickedPointTwo!.entityId,secondPointIndex:pickedPointTwo!.index}:{})};
  const solved=solveSketchConstraints({...active,dimensions:[...(active.dimensions||[]),dimension]});
  onSketchesChange(sketches.map(s=>s.id===active.id?solved:s));
 };
 const closeProfile=()=>{
  if(!active)return;const target=[...active.entities].reverse().find(e=>e.kind==="polyline"&&!e.closed);
  if(!target||target.points.length<3)return;
  onSketchesChange(sketches.map(s=>s.id===active.id?{...s,entities:s.entities.map(e=>e.id===target.id?{...e,closed:true}:e)}:s));
 };
 const downloadSketchDxf=()=>{
  if(!active)return;
  const source=exportCadSketchDxf([active]);
  const url=URL.createObjectURL(new Blob([source],{type:"application/dxf"}));
  const anchor=document.createElement("a");anchor.href=url;anchor.download=(active.name||"IlianaLift-Sketch").replace(/[^a-zA-Z0-9_-]+/g,"-")+".dxf";anchor.click();URL.revokeObjectURL(url);
 };
 const addConstraint=(kind:SketchConstraintKind)=>{
  if(!active||!constraintFirstEntity)return;const target=constraintFirstEntity;if(kind==="lock-point"&&!target.points.length)return;
  const needsTwo=!["distance","radius","minor-radius","ellipse-ratio","horizontal","vertical","horizontal-distance","vertical-distance","fixed","lock-point"].includes(kind);
  const pickedSecondId=["angle","parallel","perpendicular","tangent"].includes(kind)?pickedSegmentTwo?.entityId:["coincident","point-distance","x-distance","y-distance","midpoint","point-on-line","point-on-curve","point-on-circle","point-on-ellipse"].includes(kind)?pickedPointTwo?.entityId:undefined;
  const allowSameEntity=["angle","parallel","perpendicular","coincident","point-distance","x-distance","y-distance"].includes(kind);
  const secondId=pickedSecondId||constraintSecondEntity?.id;
  const second=secondId?active.entities.find(entity=>entity.id===secondId&&(allowSameEntity||entity.id!==target.id)):undefined;
  if(needsTwo&&!second)return;
  const ids=needsTwo?[target.id,second!.id]:[target.id];
  const firstEntity=target;
  const suggested=firstEntity.kind==="ellipse"?(kind==="minor-radius"?firstEntity.minorRadius:kind==="ellipse-ratio"?(firstEntity.minorRadius||1)/(firstEntity.radius||1):firstEntity.radius):firstEntity.dimensionMm||(firstEntity.radius?firstEntity.radius:100);
  const reference=kind==="fixed"?{points:firstEntity.points.map(point=>({...point})),radius:firstEntity.radius,minorRadius:firstEntity.minorRadius,startAngleRad:firstEntity.startAngleRad,endAngleRad:firstEntity.endAngleRad}:kind==="lock-point"?{points:[{...(firstEntity.points[constraintPointIndex]||firstEntity.points[0])}]}:undefined;
  const c={id:createCadId(),kind,entityIds:ids,segmentIndex:constraintSegmentIndex,secondSegmentIndex:constraintSecondSegmentIndex,pointIndex:constraintPointIndex,secondPointIndex:constraintSecondPointIndex,...(reference?{reference}:{}),...(["distance","radius","minor-radius","ellipse-ratio","horizontal-distance","vertical-distance","point-distance","x-distance","y-distance"].includes(kind)?{value:Math.max(0.001,Number(suggested)||1)}:kind==="angle"?{value:90}:{})};
  onSketchesChange(sketches.map(s=>s.id===active.id?solveSketchConstraints({...s,constraints:[...s.constraints,c]}):s));
 };
 const makeSolid=()=>{
  if(!active)return;const target=[...active.entities].reverse().find(e=>e.closed);if(!target)return;
  const profile=sketchEntityToProfile(target,solidOperation),validation=validateClosedProfile(profile);
  if(!validation.valid)return;
  onCreateSolid({kind:solidOperation,plane:active.plane,profile,depthMm:solidDepth,revolveAngleDeg:solidOperation==="revolve"?revolveAngleDeg:undefined,segments:64,sourceSketchId:active.id},solidName);
 };
 const createJoint=()=>{
  if(selected.length<2)return;const parent=parts.find(p=>p.id===selected[0]),child=parts.find(p=>p.id===selected[1]);if(!parent||!child)return;
  const parentQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(parent.rotationX||0,parent.rotationY||0,parent.rotationZ||0,"XYZ"));
  const childQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(child.rotationX||0,child.rotationY||0,child.rotationZ||0,"XYZ"));
  const childPivotWorld=new THREE.Vector3(child.x,child.y,child.z).add(new THREE.Vector3(jointChildOffset.x,jointChildOffset.y,jointChildOffset.z).applyQuaternion(childQ));
  const parentLocalOffset=childPivotWorld.sub(new THREE.Vector3(parent.x,parent.y,parent.z)).applyQuaternion(parentQ.invert());
  onJointsChange([...joints,{id:createCadId(),kind:jointKind,parentPartId:parent.id,childPartId:child.id,offset:{x:parentLocalOffset.x,y:parentLocalOffset.y,z:parentLocalOffset.z},childOffset:{...jointChildOffset},axis:jointAxis,value:jointValue,secondaryValue:jointSecondaryValue,tertiaryValue:jointTertiaryValue,ratio:jointRatio,pitchMm:jointPitchMm,linearToleranceMm:jointLinearToleranceMm,angularToleranceDeg:jointAngularToleranceDeg,rotationOffset:{x:(child.rotationX||0)-(parent.rotationX||0),y:(child.rotationY||0)-(parent.rotationY||0),z:(child.rotationZ||0)-(parent.rotationZ||0)}}]);
};
const runExactInterferenceCheck=async()=>{
  const candidates=parts.filter(part=>Boolean(part.occtMesh?.brep));
  if(candidates.length<2){setOcctMessage(tr("برای بررسی دقیق حداقل دو قطعه دارای B-rep لازم است."));return;}
  setOcctBusy(true);setOcctMessage(tr("در حال بررسی اشتراک هندسی قطعات با OCCT…"));
  let worker:Worker|undefined,blobUrl:string|undefined;
  try{
   const url=OCCT_CAD_WORKER_URL;
   const response=await fetch(url);if(!response.ok)throw new Error(tr("دریافت Worker برخوردسنجی OCCT ناموفق بود."));
   blobUrl=URL.createObjectURL(new Blob([await response.text()],{type:"text/javascript"}));worker=new Worker(blobUrl,{type:"module"});
   const current=worker,currentUrl=blobUrl;
   const result=await new Promise<OcctWorkerResult>((resolve,reject)=>{
    const cleanup=()=>{current.terminate();URL.revokeObjectURL(currentUrl);};
    current.onmessage=(event:MessageEvent)=>{if(event.data?.type==="occt-solid-error"){cleanup();reject(new Error(event.data.message||"خطای OCCT"));}else if(event.data?.type==="occt-interference-result"){cleanup();resolve(event.data);}};
    current.onerror=(event:ErrorEvent)=>{cleanup();reject(new Error(event.message||"خطای Worker برخوردسنجی"));};
    current.postMessage({type:"interference-check",parts:candidates.map(part=>({id:part.id,brep:part.occtMesh!.brep,x:part.x,y:part.y,z:part.z,width:part.width,depth:part.depth,height:part.height,rotationX:part.rotationX||0,rotationY:part.rotationY||0,rotationZ:part.rotationZ||0})),volumeToleranceMm3:occtVolumeMm3,distanceToleranceMm:occtDistanceMm});
   });
   setExactInterferenceResults(result.results||[]);
   setOcctMessage("بررسی دقیق OCCT انجام شد · "+result.checkedPairs+" جفت بررسی شد · "+(result.results||[]).length+" مورد برخورد/تماس/خطا");
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{worker?.terminate();if(blobUrl)URL.revokeObjectURL(blobUrl);setOcctBusy(false);}
 };
 const runMotionSimulation=()=>{
  try{
   const baseline=parts.map(part=>({...part}));
   const driver=joints.find(joint=>joint.id===motionJointId);
   const fromValue=motionInputToSolverValue(driver?.kind||"slider",motionFrom);
   const toValue=motionInputToSolverValue(driver?.kind||"slider",motionTo);
   const frames=simulateAssemblyMotion(baseline,joints,motionJointId,fromValue,toValue,motionSteps,{mode:kinematicMode});
   const successfulFrames=frames.filter(frame=>frame.status.motionFrameState==="solved").length;
   const failedIndex=frames.findIndex(frame=>frame.status.motionFrameState==="failed");
   setMotionPlaying(false);setMotionBaselineParts(baseline);setMotionFrames(frames);setMotionFrameIndex(0);setExactMotionResults([]);
   onMotionPreview(frames[0]?.parts||baseline);
   setOcctMessage(failedIndex>=0
    ? "پیش‌نمایش با توقف ایمن · "+successfulFrames+" فریم معتبر · شکست در فریم "+(failedIndex+1)+" · فریم‌های بعدی مسدود شدند."
    : "شبیه‌سازی پیش‌نمایش شد · "+successfulFrames+" فریم معتبر · باقیمانده نهایی "+frames[frames.length-1].status.residual.toExponential(2));
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
 };
 const runExactMotionInterferenceCheck=async()=>{
  const selectedFrames=selectCadMotionFramesForExactCheck(motionFrames,exactMotionSamples);
  if(!selectedFrames.length){setOcctMessage("ابتدا یک مسیر حرکت با فریم‌های همگرا محاسبه کنید.");return;}
  const requestRevision=projectRevisionRef.current;
  setOcctBusy(true);setOcctMessage("در حال بررسی دقیق B-rep روی "+selectedFrames.length+" فریم منتخب…");
  try{
   const collected=[];
   for(const frame of selectedFrames){
    if(projectRevisionRef.current!==requestRevision)throw new Error("نسخه پروژه در حین بررسی مسیر تغییر کرد؛ نتایج منسوخ کنار گذاشته شدند.");
    const exactParts=frame.parts.filter(part=>Boolean(part.occtMesh?.brep));
    const unverifiedPartIds=frame.parts.filter(part=>!part.occtMesh?.brep).map(part=>part.id);
    if(exactParts.length<2){collected.push({frameIndex:frame.index,driverValue:frame.driverValue,checkedPairs:0,unverifiedPartIds,results:[]});continue;}
    const report=await inspectOcctAssemblyInterferences(exactParts,{volumeToleranceMm3:occtVolumeMm3,distanceToleranceMm:occtDistanceMm,timeoutMs:60000});
    if(projectRevisionRef.current!==requestRevision)throw new Error("نسخه پروژه در حین بررسی مسیر تغییر کرد؛ نتایج منسوخ کنار گذاشته شدند.");
    collected.push({frameIndex:frame.index,driverValue:frame.driverValue,checkedPairs:report.checkedPairs,unverifiedPartIds,results:report.results.filter(item=>item.kind!=="separated")});
   }
   setExactMotionResults(collected);
   const findings=collected.reduce((sum,frame)=>sum+frame.results.length,0);
   setOcctMessage("بررسی دقیق B-rep مسیر پایان یافت · "+collected.length+" فریم منتخب · "+findings+" مورد برخورد/تماس/خطا · این بررسی نمونه‌ای است، نه تضمین پیوستگی کامل مسیر.");
  }catch(error){setOcctMessage(error instanceof Error?error.message:String(error));}
  finally{setOcctBusy(false);}
 };
 const applyMotionFrame=()=>{
  const frame=motionFrames[motionFrameIndex];
  if(!frame?.status.solved)return;
  setMotionPlaying(false);onPartsChange(frame.parts);onMotionPreview(null);setMotionBaselineParts(null);setMotionFrames([]);setOcctMessage("فریم انتخاب‌شده به پروژه اعمال شد.");
 };
 const restoreMotionBaseline=()=>{
  if(!motionBaselineParts)return;
  setMotionPlaying(false);onMotionPreview(null);setMotionBaselineParts(null);setMotionFrames([]);setMotionFrameIndex(0);setExactMotionResults([]);setOcctMessage("پیش‌نمایش لغو شد؛ وضعیت اصلی پروژه حفظ شده است.");
 };
 const sketchPoint=(entity:SketchEntity|undefined,index?:number)=>{
  if(!entity||!entity.points.length)return undefined;
  if(entity.kind==="arc"||entity.kind==="spline"){
   const points=sampleSketchEntity(entity,128);if(!points.length)return undefined;
   if(index===undefined||index===0)return points[0];
   if(index===(entity.kind==="arc"?1:entity.points.length-1))return points[points.length-1];
  }
  return entity.points[Math.max(0,Math.min(entity.points.length-1,index??0))];
 };
 const sketchSegment=(entity:SketchEntity|undefined,index?:number):[{x:number;y:number},{x:number;y:number}]|undefined=>{
  if(!entity)return undefined;
  if(entity.kind==="polyline"){
   if(entity.points.length<2)return undefined;
   const i=Math.max(0,Math.min(entity.points.length-2,index??0));return [entity.points[i],entity.points[i+1]];
  }
  if(entity.kind==="arc"||entity.kind==="spline"){
   const points=sampleSketchEntity(entity,128);if(points.length<2)return undefined;
   const i=Math.max(0,Math.min(points.length-2,index??0));return [points[i],points[i+1]];
  }
  return undefined;
 };
 const sketchAnchor=(entity:SketchEntity|undefined)=>{
  if(!entity)return {x:24,y:24};
  if(entity.kind==="circle"||entity.kind==="ellipse")return entity.points[0]||{x:24,y:24};
  const points=entity.kind==="arc"||entity.kind==="spline"?sampleSketchEntity(entity,48):entity.points;
  if(!points.length)return {x:24,y:24};
  return points.reduce((sum,point)=>({x:sum.x+point.x/points.length,y:sum.y+point.y/points.length}),{x:0,y:0});
 };
 const constraintShortLabel=(kind:string)=>({horizontal:"H",vertical:"V",parallel:"∥",perpendicular:"⊥",coincident:"Coin",equal:"=","equal-radius":"R=",concentric:"◎",tangent:"Tan",distance:"D",radius:"R","minor-radius":"r",angle:"∠","horizontal-distance":"ΔX","vertical-distance":"ΔY",midpoint:"Mid","point-on-line":"On L","point-on-curve":"On C","point-on-circle":"On ○","point-on-ellipse":"On E","point-distance":"Dist","x-distance":"ΔX","y-distance":"ΔY",fixed:"Fix","lock-point":"Lock","ellipse-ratio":"Ratio"} as Record<string,string>)[kind]||kind;
 const constraintState=(id:string)=>active?.solverStatus?.constraintDiagnostics?.find(item=>item.constraintId===id)?.state;
 return <section dir={direction} className="mt-4 space-y-4 rounded-lg border bg-white p-4 text-slate-800">
  <header><span className="text-xs tracking-widest text-amber-700">ADVANCED CAD KERNEL</span><h2 className="text-lg font-bold">{tr("مونتاژ مقید، برخوردسنجی Mesh/BVH و مدل‌سازی Sketch")}</h2></header>
  <div className="grid gap-4 xl:grid-cols-2">
   <section className="space-y-3 rounded border p-3"><h3 className="font-bold">{tr("انتخاب گروهی و مونتاژهای سلسله‌مراتبی")}</h3>
    <div className="max-h-44 space-y-1 overflow-auto">{parts.map(p=><label key={p.id} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" checked={selected.includes(p.id)} onChange={()=>setSelected(v=>v.includes(p.id)?v.filter(id=>id!==p.id):[...v,p.id])}/>{p.name}<small className="text-slate-400">{p.id}</small></label>)}</div>
    <div className="flex flex-wrap gap-2"><select aria-label="مونتاژ والد" className="min-h-10 rounded border px-2" value={parentAssemblyId} onChange={e=>setParentAssemblyId(e.target.value)}><option value="">{tr("مونتاژ ریشه")}</option>{assemblies.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select><input aria-label="نام مونتاژ" className="min-h-10 min-w-0 flex-1 rounded border px-2" value={name} onChange={e=>setName(e.target.value)}/><button className="rounded bg-slate-800 px-3 text-sm text-white" disabled={selected.length<2} onClick={createAssembly}>{tr("ثبت مونتاژ")}</button></div>
    <div className="grid grid-cols-3 gap-2">{(["x","y","z"] as const).map(a=><label key={a} className="text-xs">{a.toUpperCase()} mm<input className="mt-1 min-h-10 w-full rounded border px-2" type="number" value={delta[a]} onChange={e=>setDelta(v=>({...v,[a]:Number(e.target.value)}))}/></label>)}</div>
    <button className="min-h-10 w-full rounded border" disabled={!selected.length} onClick={()=>onPartsChange(translateEngineeringParts(parts,selected,delta))}>{tr("جابه‌جایی گروهی")}</button>
    <div className="rounded border-t pt-2"><b className="text-sm">{tr("رابطه مکانیکی قطعات")}</b><div className="mt-2 flex flex-wrap gap-2"><select aria-label="نوع اتصال" className="min-h-10 rounded border px-2" value={jointKind} onChange={e=>setJointKind(e.target.value as CadJoint["kind"])}><option value="fixed">{tr("صلب / ثابت")}</option><option value="revolute">{tr("لولایی")}</option><option value="slider">{tr("کشویی")}</option><option value="distance">{tr("فاصله ثابت")}</option><option value="cylindrical">{tr("استوانه‌ای")}</option><option value="screw">{tr("پیچی")}</option><option value="gear">{tr("چرخ‌دنده")}</option><option value="belt">{tr("تسمه")}</option><option value="planar">{tr("صفحه‌ای")}</option><option value="ball">{tr("کروی")}</option></select><select aria-label="محور اتصال" className="min-h-10 rounded border px-2" value={jointAxis} onChange={e=>setJointAxis(e.target.value as "x"|"y"|"z")}><option value="x">X</option><option value="y">Y</option><option value="z">Z</option></select><input aria-label="آفست محلی محور فرزند X" title="مختصات محلی محور اتصال روی قطعه فرزند، X" type="number" className="min-h-10 w-20 rounded border px-2" value={jointChildOffset.x} onChange={e=>setJointChildOffset(v=>({...v,x:Number(e.target.value)}))}/><input aria-label="آفست محلی محور فرزند Y" title="مختصات محلی محور اتصال روی قطعه فرزند، Y" type="number" className="min-h-10 w-20 rounded border px-2" value={jointChildOffset.y} onChange={e=>setJointChildOffset(v=>({...v,y:Number(e.target.value)}))}/><input aria-label="آفست محلی محور فرزند Z" title="مختصات محلی محور اتصال روی قطعه فرزند، Z" type="number" className="min-h-10 w-20 rounded border px-2" value={jointChildOffset.z} onChange={e=>setJointChildOffset(v=>({...v,z:Number(e.target.value)}))}/><input aria-label="مقدار اصلی اتصال" title="مقدار اصلی: mm یا rad بر اساس نوع اتصال" type="number" className="min-h-10 w-20 rounded border px-2" value={jointValue} onChange={e=>setJointValue(Number(e.target.value))}/><input aria-label="مقدار دوم اتصال" title="مقدار دوم برای استوانه‌ای و صفحه‌ای" type="number" className="min-h-10 w-20 rounded border px-2" value={jointSecondaryValue} onChange={e=>setJointSecondaryValue(Number(e.target.value))}/><input aria-label="مقدار سوم اتصال" title="زاویه سوم برای مفصل کروی برحسب rad" type="number" className="min-h-10 w-20 rounded border px-2" value={jointTertiaryValue} onChange={e=>setJointTertiaryValue(Number(e.target.value))}/><input aria-label="نسبت انتقال" title="نسبت چرخ‌دنده یا تسمه" type="number" step=".01" className="min-h-10 w-20 rounded border px-2" value={jointRatio} onChange={e=>setJointRatio(Number(e.target.value))}/><input aria-label="گام پیچ mm" title="گام پیچ برحسب میلی‌متر" type="number" className="min-h-10 w-20 rounded border px-2" value={jointPitchMm} onChange={e=>setJointPitchMm(Number(e.target.value))}/><input aria-label="تلرانس خطی اتصال mm" placeholder="Tol خطی mm" title="تلرانس خطی مجاز رابط اتصال، حداکثر ۱۰ میلی‌متر" type="number" min="0.0001" max="10" step="0.01" className="min-h-10 w-20 rounded border px-2" value={jointLinearToleranceMm} onChange={e=>setJointLinearToleranceMm(Math.min(10,Math.max(0.0001,Number(e.target.value)||0.1)))}/><input aria-label="تلرانس زاویه‌ای اتصال درجه" placeholder="Tol زاویه °" title="تلرانس زاویه‌ای مجاز رابط اتصال، حداکثر ۱۰ درجه" type="number" min="0.0001" max="10" step="0.01" className="min-h-10 w-20 rounded border px-2" value={jointAngularToleranceDeg} onChange={e=>setJointAngularToleranceDeg(Math.min(10,Math.max(0.0001,Number(e.target.value)||0.1)))}/><button className="rounded bg-slate-800 px-3 text-sm text-white" disabled={selected.length!==2} onClick={createJoint}>{tr("ایجاد اتصال")}</button></div><p className="mt-1 text-xs text-slate-500">{joints.length} اتصال ثبت‌شده؛ روابط پس از تغییر ابعاد و قیود Sketch دوباره حل می‌شوند.</p><div className="mt-2 rounded border p-2 text-xs"><label className="mb-2 flex items-center gap-2">مدل سینماتیک<select aria-label="مدل سینماتیک" className="min-h-8 rounded border px-2" value={kinematicMode} onChange={e=>updateMotionSettings({mode:e.target.value as "spatial"|"planar"})}><option value="spatial">فضایی سه‌بعدی</option><option value="planar">صفحه‌ای دوبعدی (محورهای لولایی Z)</option></select></label><b>وضعیت حل‌گر اسمبلی:</b> {kinematic.constraintState|| (kinematic.solved?"همگرا":"نامشخص")} · درجه آزادی: {kinematic.degreesOfFreedom??kinematic.movableDof} · رتبه ژاکوبین: {kinematic.jacobianRank??"—"} · معادلات افزونه: {kinematic.redundantEquations??"—"}<p className="mt-1 text-slate-500">{kinematic.message}</p>{kinematic.mechanismDiagnostics&&<p className="mt-1">اجزای مستقل: {kinematic.mechanismDiagnostics.componentCount} · حلقه‌های مستقل: {kinematic.mechanismDiagnostics.independentLoopCount}{kinematic.mechanismDiagnostics.fourBarCandidates.map(loop=><span key={loop.jointIds.join("|")} className={loop.matches?"ml-2 text-emerald-700":"ml-2 text-amber-700"}>چهارمیله‌ای: DOF مرجع ۱ / محاسبه {loop.observedDof} · {loop.matches?"مطابق":"عدم تطابق"}</span>)}</p>}{kinematic.mechanismDiagnostics?.loops.filter(loop=>loop.state==="inconsistent").map((loop,index)=><p key={index} className="text-amber-700">حلقه ناسازگار ({loop.jointIds.join("، ")}): باقیمانده {loop.residual.toExponential(2)}</p>)}{kinematic.singularity&&<p className={kinematic.singularity.rankDrop>0?"text-amber-700":"text-slate-500"}>وضعیت تکینگی: {kinematic.singularity.state} · افت رتبه: {kinematic.singularity.rankDrop} · نسبت شرط: {kinematic.singularity.conditionRatio.toExponential(2)}</p>}{kinematic.referenceMobility&&<p className={kinematic.referenceMobility.matches?"text-emerald-700":"text-amber-700"}>مرجع تک‌اتصالی {kinematic.referenceMobility.jointKind}: درجه آزادی مورد انتظار {kinematic.referenceMobility.expected} · محاسبه‌شده {kinematic.referenceMobility.observed} · {kinematic.referenceMobility.matches?"مطابق":"نیازمند بررسی"}</p>}{kinematic.jointDiagnostics?.filter(item=>item.state==="violated").map(item=><p key={item.jointId} className="text-amber-700">اتصال {item.jointId}: باقیمانده {item.residual.toExponential(2)}</p>)}</div>
     <div className="mt-3 space-y-2 rounded border bg-slate-50 p-2">
      <b className="text-xs">{tr("شبیه‌سازی حرکت مکانیزم")}</b>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
       <label className="text-xs">{tr("اتصال محرک")}<select className="mt-1 min-h-9 w-full rounded border px-2" value={motionJointId} onChange={e=>updateMotionSettings({driverJointId:e.target.value})}><option value="">{tr("انتخاب اتصال")}</option>{joints.filter(j=>["revolute","slider","screw"].includes(j.kind)).map(j=><option key={j.id} value={j.id}>{j.kind} · {j.id}</option>)}</select></label>
       <label className="text-xs">{tr("شروع")} · {motionDriverAngular?"درجه":"mm"}<input type="number" className="mt-1 min-h-9 w-full rounded border px-2" value={motionFrom} onChange={e=>updateMotionSettings({from:Number(e.target.value)})}/></label>
       <label className="text-xs">{tr("پایان")} · {motionDriverAngular?"درجه":"mm"}<input type="number" className="mt-1 min-h-9 w-full rounded border px-2" value={motionTo} onChange={e=>updateMotionSettings({to:Number(e.target.value)})}/></label>
       <label className="text-xs">{tr("تعداد فریم")}<input type="number" min="2" max="180" className="mt-1 min-h-9 w-full rounded border px-2" value={motionSteps} onChange={e=>updateMotionSettings({frameCount:Math.max(2,Math.min(180,Number(e.target.value)||2))})}/></label>
      </div>
      <button className="min-h-9 rounded border px-3 text-xs" disabled={!motionJointId||occtBusy} onClick={runMotionSimulation}>{tr("محاسبه مسیر حرکت")}</button>{motionFrames.length>0&&<div className="flex flex-wrap gap-2"><button className="min-h-9 rounded border px-3 text-xs" disabled={motionPlaying||!motionFrames.length||motionFrameIndex===0} onClick={()=>setMotionFrameIndex(index=>Math.max(0,index-1))}>فریم قبل</button><button className="min-h-9 rounded border px-3 text-xs" disabled={!motionFrames.length||motionFrameIndex>=motionFrames.length-1} onClick={()=>setMotionPlaying(value=>!value)}>{motionPlaying?"توقف پخش":"پخش مسیر"}</button><button className="min-h-9 rounded border px-3 text-xs" disabled={motionPlaying||!motionFrames.length||motionFrameIndex>=motionFrames.length-1} onClick={()=>setMotionFrameIndex(index=>Math.min(motionFrames.length-1,index+1))}>فریم بعد</button><button className="min-h-9 rounded bg-slate-800 px-3 text-xs text-white" disabled={!motionFrames[motionFrameIndex]?.status.solved||!motionBaselineParts} onClick={applyMotionFrame}>{tr("اعمال فریم به پروژه")}</button><button className="min-h-9 rounded border px-3 text-xs" disabled={!motionBaselineParts} onClick={restoreMotionBaseline}>{tr("لغو پیش‌نمایش / حفظ وضعیت اولیه")}</button><button className="min-h-9 rounded border border-amber-700 px-3 text-xs" disabled={occtBusy||!motionFrames.some(frame=>frame.status.motionFrameState==="solved")||parts.filter(part=>part.occtMesh?.brep).length<2} onClick={runExactMotionInterferenceCheck}>بررسی دقیق OCCT مسیر ({exactMotionSamples} فریم)</button></div>}
      {motionFrames.length>0&&<div className="space-y-1"><label className="block text-xs">فریم {motionFrameIndex+1} از {motionFrames.length} · مقدار محرک {(motionDriverJoint?motionSolverValueToDisplay(motionDriverJoint.kind,motionFrames[motionFrameIndex]?.driverValue??0):motionFrames[motionFrameIndex]?.driverValue)?.toFixed(3)} {motionDriverAngular?"°":"mm"}</label><input aria-label="انتخاب فریم شبیه‌سازی" type="range" min="0" max={motionFrames.length-1} value={motionFrameIndex} onChange={e=>{setMotionPlaying(false);const index=Number(e.target.value);setMotionFrameIndex(index);const frame=motionFrames[index];if(frame)onMotionPreview(frame.parts);}} className="w-full"/><p className="text-xs text-slate-500">باقیمانده قید: {motionFrames[motionFrameIndex]?.status.residual.toExponential(2)} · جابه‌جایی فریم: {motionFrames[motionFrameIndex]?.status.motionContinuityDelta?.toFixed(3)??"—"} mm · تغییر زاویه: {((motionFrames[motionFrameIndex]?.status.motionAngularContinuityDelta||0)*180/Math.PI).toFixed(3)}° · برخوردهای فریم: {motionFrames[motionFrameIndex]?.status.collisionCount??0} · {motionFrames[motionFrameIndex]?.status.motionFrameState==="blocked"?"مسدود پس از شکست قبلی":motionFrames[motionFrameIndex]?.status.motionFrameState==="failed"?"شکست حل · وضعیت معتبر قبلی حفظ شد":motionFrames[motionFrameIndex]?.status.solved?"همگرا":"نیازمند بازبینی"}</p>{motionFrames[motionFrameIndex]?.status.motionFrameState==="failed"&&<p role="alert" className="text-amber-700">این فریم همگرا نشد. هندسهٔ نمایش‌داده‌شده آخرین وضعیت معتبر است و فریم ناموفق قابل اعمال به پروژه نیست.</p>}{motionFrames[motionFrameIndex]?.status.motionFrameState==="blocked"&&<p className="text-amber-700">برای جلوگیری از ادامه از یک وضعیت نامعتبر، این فریم محاسبه نشده است؛ آخرین وضعیت معتبر نمایش داده می‌شود.</p>}{motionFrames[motionFrameIndex]?.status.sweptSamplingDiagnostics?.capped&&<p className="text-amber-700">هشدار: نمونه‌برداری مسیر به سقف {motionFrames[motionFrameIndex].status.sweptSamplingDiagnostics.maxSamples} رسید؛ {motionFrames[motionFrameIndex].status.sweptSamplingDiagnostics.requestedSteps} گام درخواست شد و {motionFrames[motionFrameIndex].status.sweptSamplingDiagnostics.usedSteps} گام بررسی شد. نتیجه تضمین پوشش کامل مسیر نیست.</p>}{(motionFrames[motionFrameIndex]?.status as typeof motionFrames[number]["status"] & {degreesOfFreedomDelta?:number}).degreesOfFreedomDelta!==0&&<p className="text-amber-700">تغییر درجه آزادی نسبت به فریم قبل: {(motionFrames[motionFrameIndex]?.status as typeof motionFrames[number]["status"] & {degreesOfFreedomDelta?:number}).degreesOfFreedomDelta}</p>}{((motionFrames[motionFrameIndex]?.status as typeof motionFrames[number]["status"] & {sweptCollisionPairs?:Array<{firstId:string;secondId:string}>}).sweptCollisionPairs||[]).map(pair=><p key={pair.firstId+"|"+pair.secondId} className="text-rose-700">برخورد در مسیر نمونه‌برداری‌شده: {pair.firstId} ↔ {pair.secondId}</p>)}{motionFrames[motionFrameIndex]?.status.solved===false&&<p className="text-amber-700">این فریم به جواب معتبر نرسیده است؛ مسیر حرکت در این نقطه قابل تأیید نیست.</p>}</div>}
     </div>{jointIssues.length>0&&<div className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">{jointIssues.map(issue=><p key={issue.jointId}>{issue.message}</p>)}</div>}{assemblyIssues.length>0&&<div role="alert" className="mt-2 rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">{assemblyIssues.map((issue,index)=><p key={issue.assemblyId+"-"+issue.code+"-"+index}>مونتاژ {issue.assemblyId||"بدون شناسه"}: {issue.message}</p>)}</div>}</div>
    <div className="space-y-2 rounded border bg-slate-50 p-2 text-xs"><b>درخت ساختاری مونتاژ</b>{assemblyTreeRows.length===0?<p className="text-slate-500">هنوز مونتاژی ثبت نشده است.</p>:assemblyTreeRows.map(row=><div key={row.assembly.id} style={{paddingInlineStart:row.depth*16}} className="rounded border bg-white p-2"><div className="flex flex-wrap items-center justify-between gap-2"><b>{row.depth>0?"↳ ":"▣ "}{row.assembly.name}</b><button className="rounded border px-2 py-1" onClick={()=>onPartsChange(moveAssemblyTree(parts,assemblies,row.assembly.id,delta))}>{tr("حرکت زیرمونتاژ")}</button></div><div className="mt-1 flex flex-wrap gap-1">{row.assembly.partIds.map(id=><span key={id} className="rounded bg-slate-100 px-2 py-1">{parts.find(part=>part.id===id)?.name||("قطعه ناموجود: "+id)}</span>)}</div></div>)}{unassignedAssemblyParts.length>0&&<div className="rounded border border-dashed p-2"><b>قطعات خارج از مونتاژ:</b> {unassignedAssemblyParts.map(part=>part.name).join("، ")}</div>}<div className="border-t pt-2"><b>وضعیت اتصال‌های مکانیکی</b>{joints.length===0?<p className="text-slate-500">اتصالی ثبت نشده است.</p>:joints.map(joint=>{const issue=jointIssues.find(item=>item.jointId===joint.id);const diagnostic=kinematic.jointDiagnostics?.find(item=>item.jointId===joint.id);const tolerance=jointToleranceResults.find(item=>item.jointId===joint.id);const state=issue||tolerance?.state==="invalid"?"نامعتبر":tolerance?.state==="exceeded"?"خارج از تلرانس":diagnostic?.state==="satisfied"?"در محدوده حل‌گر":"نیازمند بازبینی";return <p key={joint.id} className={issue||tolerance?.state!=="within-tolerance"||diagnostic?.state==="violated"?"mt-1 text-amber-800":"mt-1 text-slate-600"}>{parts.find(part=>part.id===joint.parentPartId)?.name||joint.parentPartId} → {parts.find(part=>part.id===joint.childPartId)?.name||joint.childPartId} · {joint.kind} · {state}{diagnostic? " · باقیمانده حل‌گر "+diagnostic.residual.toExponential(2):""}{tolerance? " · Δخطی "+tolerance.linearResidualMm.toFixed(4)+"/"+tolerance.linearToleranceMm+" mm"+(tolerance.angularResidualDeg!==undefined?" · Δزاویه "+tolerance.angularResidualDeg.toFixed(4)+"/"+tolerance.angularToleranceDeg+"°":""):""}<label className="mr-2 inline-flex items-center gap-1">± mm<input aria-label={"تلرانس خطی اتصال "+joint.id} type="number" min="0.0001" max="10" step="0.01" className="w-16 rounded border px-1 py-1" value={joint.linearToleranceMm??0.1} onChange={e=>onJointsChange(joints.map(item=>item.id===joint.id?{...item,linearToleranceMm:Math.min(10,Math.max(0.0001,Number(e.target.value)||0.1))}:item))}/></label>{joint.kind!=="ball"&&joint.kind!=="distance"&&<label className="inline-flex items-center gap-1">± °<input aria-label={"تلرانس زاویه‌ای اتصال "+joint.id} type="number" min="0.0001" max="10" step="0.01" className="w-16 rounded border px-1 py-1" value={joint.angularToleranceDeg??0.1} onChange={e=>onJointsChange(joints.map(item=>item.id===joint.id?{...item,angularToleranceDeg:Math.min(10,Math.max(0.0001,Number(e.target.value)||0.1))}:item))}/></label>}</p>;})}</div></div>
   </section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("عملیات دقیق بولی OCCT")}</h3><p className="text-xs text-slate-500">{tr("دو قطعه OCCT-backed را از فهرست انتخاب کنید تا نتیجه B-rep جدید ساخته و به مدل مرکزی افزوده شود.")}</p><div className="flex flex-wrap gap-2"><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==2||occtBusy||selected.some(id=>!parts.find(p=>p.id===id)?.occtMesh?.brep)} onClick={()=>makeBooleanOperation("cut")}>{tr("تفریق (Cut)")}</button><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==2||occtBusy||selected.some(id=>!parts.find(p=>p.id===id)?.occtMesh?.brep)} onClick={()=>makeBooleanOperation("fuse")}>{tr("اتحاد (Fuse)")}</button><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==2||occtBusy||selected.some(id=>!parts.find(p=>p.id===id)?.occtMesh?.brep)} onClick={()=>makeBooleanOperation("common")}>{tr("اشتراک (Common)")}</button></div></section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("Primitive · حجم‌های پایه دقیق")}</h3><select className="min-h-10 rounded border px-2 text-sm" value={primitiveType} onChange={e=>setPrimitiveType(e.target.value as "box"|"cylinder")}><option value="box">{tr("مکعب‌مستطیل")}</option><option value="cylinder">{tr("استوانه")}</option></select><div className="grid grid-cols-3 gap-2">{primitiveType==="box"?(["width","depth","height"] as const).map(k=><label key={k} className="text-xs">{k} mm<input className="mt-1 min-h-10 w-full rounded border px-2" type="number" min="0.1" value={primitiveSize[k]} onChange={e=>setPrimitiveSize(v=>({...v,[k]:Math.max(.1,Number(e.target.value)||.1)}))}/></label>):(["radius","height"] as const).map(k=><label key={k} className="text-xs">{k} mm<input className="mt-1 min-h-10 w-full rounded border px-2" type="number" min="0.1" value={primitiveSize[k]} onChange={e=>setPrimitiveSize(v=>({...v,[k]:Math.max(.1,Number(e.target.value)||.1)}))}/></label>)}</div><button className="rounded border px-3 py-2 text-sm" disabled={occtBusy} onClick={makePrimitiveOperation}>{tr("ساخت حجم پایه")}</button></section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("Hole Wizard · سوراخ‌کاری دقیق OCCT")}</h3><p className="text-xs text-slate-500">{tr("سوراخ استوانه‌ای کور/عبوری و خزینه پله‌ای با Boolean دقیق روی B-rep. مبدأ را روی سطح شروع سوراخ و محور را در جهت مثبت تنظیم کنید.")}</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><label className="text-xs">{tr("قطر سوراخ · mm")}<input className="mt-1 min-h-9 w-full rounded border px-2" type="number" min=".1" value={holeDiameter} onChange={e=>setHoleDiameter(Math.max(.1,Number(e.target.value)||.1))}/></label><label className="text-xs">{tr("عمق سوراخ · mm")}<input className="mt-1 min-h-9 w-full rounded border px-2" type="number" min=".1" value={holeDepth} onChange={e=>setHoleDepth(Math.max(.1,Number(e.target.value)||.1))}/></label><label className="text-xs">{tr("محور سوراخ")}<select className="mt-1 min-h-9 w-full rounded border px-2" value={holeAxis} onChange={e=>setHoleAxis(e.target.value as "x"|"y"|"z")}><option value="x">+X</option><option value="y">+Y</option><option value="z">+Z</option></select></label>{(["x","y","z"] as const).map(axis=><label key={axis} className="text-xs">مبدأ {axis.toUpperCase()} · mm<input className="mt-1 min-h-9 w-full rounded border px-2" type="number" value={holeOrigin[axis]} onChange={e=>setHoleOrigin(old=>({...old,[axis]:Number(e.target.value)}))}/></label>)}</div><div className="grid grid-cols-2 gap-2"><label className="text-xs">{tr("قطر خزینه پله‌ای · mm (صفر = بدون خزینه)")}<input className="mt-1 min-h-9 w-full rounded border px-2" type="number" min="0" value={counterboreDiameter} onChange={e=>setCounterboreDiameter(Math.max(0,Number(e.target.value)||0))}/></label><label className="text-xs">{tr("عمق خزینه · mm")}<input className="mt-1 min-h-9 w-full rounded border px-2" type="number" min=".1" value={counterboreDepth} onChange={e=>setCounterboreDepth(Math.max(.1,Number(e.target.value)||.1))}/></label></div><button className="min-h-10 w-full rounded bg-slate-900 px-3 text-sm text-white disabled:opacity-40" disabled={selected.length!==1||occtBusy||!parts.find(p=>p.id===selected[0])?.occtMesh?.brep} onClick={makeHoleOperation}>{tr("اجرای سوراخ‌کاری دقیق و ثبت Feature")}</button></section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("Sweep · امتداد پروفیل روی مسیر سه‌بعدی")}</h3><p className="text-xs text-slate-500">{tr("یک اسکچ بسته را به‌عنوان مقطع فعال کنید؛ مسیر را از یک اسکچ دیگر با منحنی باز انتخاب کنید یا مختصات XYZ را وارد کنید.")}</p><select aria-label="اسکچ مسیر Sweep" className="min-h-10 w-full rounded border px-2 text-sm" value={sweepPathSketchId} onChange={event=>setSweepPathSketchId(event.target.value)}><option value="">{tr("مسیر دستی XYZ")}</option>{sketches.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>{!sweepPathSketchId&&<textarea aria-label="مسیر سه‌بعدی Sweep به صورت JSON" className="min-h-24 w-full rounded border p-2 font-mono text-xs" value={sweepPathText} onChange={e=>setSweepPathText(e.target.value)}/>}<button className="rounded border px-3 py-2 text-sm" disabled={!active||occtBusy} onClick={makeSweepOperation}>{tr("ساخت Sweep دقیق")}</button></section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("Offset · تغییر ضخامت و فاصله سطحی")}</h3><div className="flex flex-wrap items-center gap-2"><label className="text-xs">{tr("فاصله signed mm")}<input className="mr-2 min-h-10 w-24 rounded border px-2" type="number" step=".1" value={offsetDistance} onChange={e=>setOffsetDistance(Number(e.target.value))}/></label><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==1||occtBusy||!parts.find(p=>p.id===selected[0])?.occtMesh?.brep} onClick={makeOffsetOperation}>{tr("اجرای Offset دقیق")}</button></div></section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("Transform · انتقال، دوران، آینه و مقیاس")}</h3><div className="flex flex-wrap items-center gap-2"><select className="min-h-10 rounded border px-2 text-xs" value={transformOperation} onChange={e=>setTransformOperation(e.target.value as typeof transformOperation)}><option value="translate">{tr("انتقال")}</option><option value="rotate">{tr("دوران")}</option><option value="mirror">{tr("آینه")}</option><option value="scale">{tr("مقیاس درصدی")}</option></select><select className="min-h-10 rounded border px-2 text-xs" value={transformAxis} onChange={e=>setTransformAxis(e.target.value as typeof transformAxis)}><option value="x">{tr("محور X")}</option><option value="y">{tr("محور Y")}</option><option value="z">{tr("محور Z")}</option></select><input aria-label="مقدار تبدیل هندسی" className="min-h-10 w-24 rounded border px-2" type="number" value={transformValue} onChange={e=>setTransformValue(Number(e.target.value))}/><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==1||occtBusy||!parts.find(p=>p.id===selected[0])?.occtMesh?.brep} onClick={makeTransformOperation}>{tr("اعمال تبدیل هندسی")}</button></div><p className="text-xs text-slate-500">{tr("انتقال و زاویه دوران برحسب mm و درجه؛ مقیاس به‌صورت درصد نسبت به ۱۰۰.")}</p></section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("Fillet / Chamfer دقیق OCCT")}</h3><p className="text-xs text-slate-500">{tr("یک قطعه OCCT-backed انتخاب کنید. شماره یال -۱ یعنی همه یال‌ها؛ شماره مثبت یعنی فقط همان یال توپولوژیک.")}</p><div className="flex flex-wrap items-center gap-2"><label className="text-xs">{tr("شعاع / فاصله mm")}<input aria-label="مقدار فیلتِر یا پخ" className="mr-2 min-h-10 w-24 rounded border px-2" type="number" min="0.01" step="0.1" value={edgeModifierValue} onChange={e=>setEdgeModifierValue(Math.max(0.01,Number(e.target.value)||0.01))}/></label>{persistentEdgeNames.length>0?<label className="text-xs">شناسه پایدار یال<select aria-label="انتخاب یال پایدار" className="mr-2 min-h-10 max-w-56 rounded border px-2" value={selectedEdgePersistentId} onChange={e=>setSelectedEdgePersistentId(e.target.value)}><option value="">همه یال‌ها</option>{persistentEdgeNames.filter(item=>item.status!=="unresolved").map(item=><option key={item.id} value={item.id}>یال {item.index+1} · {item.status==="matched"?"پایدار":"جدید"}</option>)}</select></label>:<label className="text-xs">{tr("شماره یال (سازگاری قدیمی)")}<input aria-label="شماره یال برای فیلت یا پخ" className="mr-2 min-h-10 w-20 rounded border px-2" type="number" min="-1" step="1" value={edgeIndex} onChange={e=>setEdgeIndex(e.target.value===""?-1:Math.floor(Number(e.target.value)))}/></label>}<button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==1||occtBusy||!parts.find(p=>p.id===selected[0])?.occtMesh?.brep} onClick={()=>makeEdgeModifier("fillet")}>{tr("گردکردن یال‌ها")}</button><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==1||occtBusy||!parts.find(p=>p.id===selected[0])?.occtMesh?.brep} onClick={()=>makeEdgeModifier("chamfer")}>{tr("پخ‌زنی یال‌ها")}</button><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==1||occtBusy||!parts.find(p=>p.id===selected[0])?.occtMesh?.brep} onClick={inspectSelectedTopology}>{tr("استخراج توپولوژی")}</button></div>{topologyReport&&<div className="rounded bg-slate-50 p-2 text-xs"><b>اعتبار: {topologyReport.valid?"معتبر":"نامعتبر"}</b> · {topologyReport.topology?.faces||0} سطح · {topologyReport.topology?.edges||0} یال · {topologyReport.topology?.vertices||0} رأس · حجم {Number(topologyReport.volumeMm3||0).toLocaleString("fa-IR")} mm³ · سطح {Number(topologyReport.surfaceAreaMm2||0).toLocaleString("fa-IR")} mm²<div className="mt-2 flex items-center gap-2"><label>{tr("چگالی kg/m³")}<input className="mr-2 w-24 rounded border px-2 py-1" type="number" value={materialDensity} onChange={e=>setMaterialDensity(Math.max(0,Number(e.target.value)||0))}/></label><b>جرم تخمینی: {(Number(topologyReport.volumeMm3||0)/1e9*materialDensity).toLocaleString("fa-IR",{maximumFractionDigits:2})} kg</b></div><p className="mt-1">مرکز جرم XYZ: {JSON.stringify(topologyReport.centerOfMass||{})} mm</p><div className="mt-2 flex flex-wrap gap-1">{(topologyReport.topologyIdentity?.faceHashes||[]).map((hash:number,index:number)=><button key={"f"+index} className={"rounded border px-2 py-1 "+((persistentFaceNames[index]?.id===selectedFacePersistentId)||(persistentFaceNames.length===0&&shellFaceIndex===index)?"bg-amber-100":"")} onClick={()=>{const name=persistentFaceNames[index];if(name)setSelectedFacePersistentId(name.id);else setShellFaceIndex(index);}}>Face {index}</button>)}{(topologyReport.topologyIdentity?.edgeHashes||[]).map((hash:number,index:number)=><button key={"e"+index} className={"rounded border px-2 py-1 "+((persistentEdgeNames[index]?.id===selectedEdgePersistentId)||(persistentEdgeNames.length===0&&edgeIndex===index)?"bg-amber-100":"")} onClick={()=>{const name=persistentEdgeNames[index];if(name)setSelectedEdgePersistentId(name.id);else setEdgeIndex(index);}}>Edge {index}</button>)}</div></div>}</section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("Shell · پوسته‌سازی دقیق OCCT")}</h3><p className="text-xs text-slate-500">{tr("یک قطعه OCCT-backed انتخاب کنید، شماره سطح بازشونده را از ترتیب توپولوژی OCCT وارد کنید و ضخامت پوسته را تعیین کنید.")}</p><div className="flex flex-wrap items-center gap-2">{persistentFaceNames.length>0?<label className="text-xs">شناسه پایدار سطح<select aria-label="انتخاب سطح پایدار" className="mr-2 min-h-10 max-w-56 rounded border px-2" value={selectedFacePersistentId} onChange={e=>setSelectedFacePersistentId(e.target.value)}><option value="">انتخاب سطح…</option>{persistentFaceNames.filter(item=>item.status!=="unresolved").map(item=><option key={item.id} value={item.id}>سطح {item.index+1} · {item.status==="matched"?"پایدار":"جدید"}</option>)}</select></label>:<label className="text-xs">{tr("شماره سطح (سازگاری قدیمی)")}<input aria-label="شماره سطح برای بازکردن" className="mr-2 min-h-10 w-20 rounded border px-2" type="number" min="0" step="1" value={shellFaceIndex} onChange={e=>setShellFaceIndex(Math.max(0,Math.floor(Number(e.target.value)||0)))}/></label>}<label className="text-xs">{tr("ضخامت mm")}<input aria-label="ضخامت پوسته" className="mr-2 min-h-10 w-24 rounded border px-2" type="number" min="0.01" step="0.1" value={edgeModifierValue} onChange={e=>setEdgeModifierValue(Math.max(0.01,Number(e.target.value)||0.01))}/></label><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==1||occtBusy||!parts.find(p=>p.id===selected[0])?.occtMesh?.brep} onClick={makeShellOperation}>{tr("ساخت پوسته")}</button></div></section>
     <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("Loft · حجم‌سازی بین مقاطع")}</h3><p className="text-xs text-slate-500">{tr("دو یا چند اسکچ بسته با آفست‌های متفاوت انتخاب کنید؛ هر اسکچ یک مقطع از حجم خواهد بود.")}</p><div className="max-h-36 space-y-1 overflow-auto">{sketches.map(s=><label key={s.id} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" checked={loftSketchIds.includes(s.id)} onChange={()=>setLoftSketchIds(v=>v.includes(s.id)?v.filter(id=>id!==s.id):[...v,s.id])}/>{s.name}<small className="text-slate-400">{s.plane} · {s.offsetMm||0} mm</small></label>)}</div><div className="flex flex-wrap items-center gap-2"><label className="text-xs"><input type="checkbox" checked={loftRuled} onChange={e=>setLoftRuled(e.target.checked)}/>{tr(" سطوح مستقیم (Ruled)")}</label><button className="rounded border px-3 py-2 text-sm" disabled={loftSketchIds.length<2||occtBusy} onClick={makeLoftOperation}>{tr("ساخت Loft دقیق")}</button></div></section>
<section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("Linear / Circular Pattern · الگوی قطعات")}</h3><p className="text-xs text-slate-500">{tr("یک قطعه OCCT-backed انتخاب کنید تا نمونه‌های دقیق خطی یا دایره‌ای ساخته شوند.")}</p><div className="flex flex-wrap items-center gap-2"><label className="text-xs">{tr("تعداد")}<input aria-label="تعداد نمونه‌های الگو" className="mr-2 min-h-10 w-20 rounded border px-2" type="number" min="2" max="500" step="1" value={patternCount} onChange={e=>setPatternCount(Math.max(2,Math.min(500,Math.floor(Number(e.target.value)||2))))}/></label><label className="text-xs">{tr("محور")}<select aria-label="محور الگو" className="mr-2 min-h-10 rounded border px-2" value={patternAxis} onChange={e=>setPatternAxis(e.target.value as "x"|"y"|"z")}><option value="x">X</option><option value="y">Y</option><option value="z">Z</option></select></label><label className="text-xs">{tr("فاصله mm")}<input aria-label="فاصله نمونه‌های الگوی خطی" className="mr-2 min-h-10 w-24 rounded border px-2" type="number" min="0.1" step="1" value={patternSpacing} onChange={e=>setPatternSpacing(Math.max(0.1,Number(e.target.value)||0.1))}/></label><label className="text-xs">{tr("زاویه °")}<input aria-label="زاویه الگوی دایره‌ای" className="mr-2 min-h-10 w-20 rounded border px-2" type="number" min="1" max="360" value={patternAngleDeg} onChange={e=>setPatternAngleDeg(Math.max(1,Math.min(360,Number(e.target.value)||1)))}/></label><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==1||occtBusy||!parts.find(p=>p.id===selected[0])?.occtMesh?.brep} onClick={()=>makePatternOperation("linear")}>{tr("الگوی خطی")}</button><button className="rounded border px-3 py-2 text-sm" disabled={selected.length!==1||occtBusy||!parts.find(p=>p.id===selected[0])?.occtMesh?.brep} onClick={()=>makePatternOperation("circular")}>{tr("الگوی دایره‌ای")}</button></div></section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">زنجیره تلرانس و انطباق ابعادی</h3>
    {!activeToleranceStack?<button className="rounded border px-3 py-2 text-sm" onClick={createToleranceStack}>ایجاد زنجیره تلرانس</button>:<>
     <div className="flex flex-wrap gap-2">{toleranceStacks.length>1&&<select aria-label="انتخاب زنجیره تلرانس" className="min-h-9 rounded border px-2 text-sm" value={activeToleranceStack.id} onChange={event=>setSelectedToleranceStackId(event.target.value)}>{toleranceStacks.map(stack=><option key={stack.id} value={stack.id}>{stack.name}</option>)}</select>}<button className="rounded border px-3 text-xs" onClick={createToleranceStack}>زنجیره جدید</button><input aria-label="نام زنجیره تلرانس" className="min-h-9 flex-1 rounded border px-2 text-sm" value={activeToleranceStack.name} onChange={event=>updateToleranceStack({name:event.target.value})}/><button className="rounded border px-3 text-xs" onClick={()=>{const next=toleranceStacks.filter(stack=>stack.id!==activeToleranceStack.id);onToleranceStacksChange(next);setSelectedToleranceStackId(next[0]?.id||"");}}>حذف زنجیره</button><button className="rounded border px-3 text-xs" onClick={()=>updateToleranceStack({dimensions:[...activeToleranceStack.dimensions,{id:createCadId(),label:"بعد جدید",nominalMm:10,lowerDeviationMm:-0.1,upperDeviationMm:0.1,direction:1,verified:false}]})}>افزودن بُعد</button></div>
     <div className="space-y-2">{activeToleranceStack.dimensions.map(dimension=><div key={dimension.id} className="grid grid-cols-2 gap-2 rounded border p-2 sm:grid-cols-4">
      <label className="text-xs">نام بُعد<input className="mt-1 min-h-9 w-full rounded border px-2" value={dimension.label} onChange={event=>updateToleranceDimension(dimension.id,{label:event.target.value})}/></label>
      <label className="text-xs">مقدار اسمی · mm<input type="number" min="0" step="0.001" className="mt-1 min-h-9 w-full rounded border px-2" value={dimension.nominalMm} onChange={event=>updateToleranceDimension(dimension.id,{nominalMm:Math.max(0,Number(event.target.value)||0)})}/></label>
      <label className="text-xs">انحراف پایین · mm<input type="number" step="0.001" className="mt-1 min-h-9 w-full rounded border px-2" value={dimension.lowerDeviationMm} onChange={event=>updateToleranceDimension(dimension.id,{lowerDeviationMm:Math.min(Number(event.target.value)||0,dimension.upperDeviationMm)})}/></label>
      <label className="text-xs">انحراف بالا · mm<input type="number" step="0.001" className="mt-1 min-h-9 w-full rounded border px-2" value={dimension.upperDeviationMm} onChange={event=>updateToleranceDimension(dimension.id,{upperDeviationMm:Math.max(Number(event.target.value)||0,dimension.lowerDeviationMm)})}/></label>
      <label className="text-xs">جهت زنجیره<select className="mt-1 min-h-9 w-full rounded border px-2" value={dimension.direction} onChange={event=>updateToleranceDimension(dimension.id,{direction:Number(event.target.value) as 1|-1})}><option value={1}>افزایشی +</option><option value={-1}>کاهشی −</option></select></label>
      <label className="text-xs">سند مرجع<input className="mt-1 min-h-9 w-full rounded border px-2" placeholder="URL یا شناسه سند" value={dimension.sourceDocument||""} onChange={event=>updateToleranceDimension(dimension.id,{sourceDocument:event.target.value})}/></label>
      <label className="text-xs">ویرایش سند<input className="mt-1 min-h-9 w-full rounded border px-2" value={dimension.sourceRevision||""} onChange={event=>updateToleranceDimension(dimension.id,{sourceRevision:event.target.value})}/></label>
      <div className="flex items-center justify-between gap-2"><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={Boolean(dimension.verified)} onChange={event=>updateToleranceDimension(dimension.id,{verified:event.target.checked})}/> بازبینی شده</label><button className="rounded border px-2 py-1 text-xs" disabled={activeToleranceStack.dimensions.length<=1} onClick={()=>updateToleranceStack({dimensions:activeToleranceStack.dimensions.filter(item=>item.id!==dimension.id)})}>حذف بُعد</button></div>
     </div>)}</div>
     {toleranceStackResult&&"error" in toleranceStackResult?<p role="alert" className="text-xs text-rose-700">{toleranceStackResult.error}</p>:toleranceStackResult&&<div className="grid grid-cols-2 gap-2 rounded bg-slate-50 p-2 text-xs sm:grid-cols-4"><p>مقدار اسمی: <b>{toleranceStackResult.nominalMm.toFixed(4)} mm</b></p><p>حد پایین بدترین حالت: <b>{toleranceStackResult.worstCaseMinimumMm.toFixed(4)} mm</b></p><p>حد بالای بدترین حالت: <b>{toleranceStackResult.worstCaseMaximumMm.toFixed(4)} mm</b></p><p>RSS: <b>{toleranceStackResult.rssMinimumMm.toFixed(4)} تا {toleranceStackResult.rssMaximumMm.toFixed(4)} mm</b></p><p className={toleranceStackResult.status==="verified"?"text-emerald-700":"text-amber-700"}>{toleranceStackResult.status==="verified"?"همه ابعاد دارای سند بازبینی‌شده‌اند":"برخی ابعاد فاقد سند معتبر یا بازبینی هستند"}</p></div>}
     <p className="text-xs text-slate-500">علامت جهت هر بُعد در زنجیره اعمال می‌شود. RSS فقط برآورد آماری است و جایگزین حد بدترین حالت یا تحلیل انطباق استاندارد نیست.</p>
    </>}
   </section>
   <section className="space-y-2 rounded border p-3"><h3 className="font-bold">{tr("برخوردسنجی Mesh BVH و B-rep دقیق OCCT")}</h3><div className="grid grid-cols-2 gap-2 rounded bg-slate-50 p-2 sm:grid-cols-4"><label className="text-xs">تلرانس غربال Mesh · mm<input type="number" min="0" max="10" step="0.01" className="mt-1 min-h-9 w-full rounded border px-2" value={meshBroadphaseMm} onChange={e=>updateToleranceSettings({meshBroadphaseMm:Math.min(10,Math.max(0,Number(e.target.value)||0))})}/></label><label className="text-xs">تلرانس فاصله OCCT · mm<input type="number" min="0.000001" max="10" step="0.001" className="mt-1 min-h-9 w-full rounded border px-2" value={occtDistanceMm} onChange={e=>updateToleranceSettings({occtDistanceMm:Math.min(10,Math.max(0.000001,Number(e.target.value)||0.001))})}/></label><label className="text-xs">تلرانس حجم اشتراک · mm³<input type="number" min="0" max="1000000" step="0.001" className="mt-1 min-h-9 w-full rounded border px-2" value={occtVolumeMm3} onChange={e=>updateToleranceSettings({occtVolumeMm3:Math.min(1000000,Math.max(0,Number(e.target.value)||0))})}/></label><label className="text-xs">فریم دقیق مسیر · ۲ تا ۲۴<input type="number" min="2" max="24" step="1" className="mt-1 min-h-9 w-full rounded border px-2" value={exactMotionSamples} onChange={e=>updateToleranceSettings({exactMotionSamples:Math.max(2,Math.min(24,Math.floor(Number(e.target.value)||2)))})}/></label></div><b className={collisions.length?"text-red-700":"text-emerald-700"}>{collisions.length} برخورد مش شناسایی شد</b><div className="max-h-40 space-y-2 overflow-auto">{collisions.map((c,i)=><div key={c.first.id+c.second.id} className="rounded border border-red-200 bg-red-50 p-2 text-xs"><b>{i+1}. {c.first.name} ↔ {c.second.name}</b><p>{tr("برخورد مثلثی با BVH")}</p></div>)}</div><button className="min-h-10 rounded border border-amber-700 px-3 text-sm disabled:opacity-40" disabled={occtBusy||parts.filter(p=>p.occtMesh?.brep).length<2} onClick={runExactInterferenceCheck}>{tr("بررسی دقیق تداخل با Boolean Common در OCCT")}</button><div className="max-h-48 space-y-2 overflow-auto">{exactInterferenceResults.map((item,index)=><div key={item.firstId+item.secondId} className="rounded border p-2 text-xs"><b>{index+1}. {parts.find(p=>p.id===item.firstId)?.name||item.firstId} ↔ {parts.find(p=>p.id===item.secondId)?.name||item.secondId}</b><p>{item.kind==="volume-interference"?"تداخل حجمی دقیق":item.kind==="geometric-contact"?"تماس هندسی بدون حجم هم‌پوشان":"خطای محاسبه"}</p>{item.overlapVolumeMm3!==undefined&&<p>حجم اشتراک: {item.overlapVolumeMm3.toLocaleString("fa-IR")} mm³</p>}{item.minimumDistanceMm!==undefined&&<p>کمترین فاصله: {item.minimumDistanceMm.toLocaleString("fa-IR")} mm · تلرانس: {(item.distanceToleranceMm??0.001).toLocaleString("fa-IR")} mm</p>}{item.contactDimension&&<p>نوع تماس: {item.contactDimension}</p>}{item.message&&<p>{item.message}</p>}</div>)}</div><div className="mt-2 max-h-52 space-y-2 overflow-auto">{exactMotionResults.map(frame=><div key={frame.frameIndex} className="rounded border p-2 text-xs"><b>فریم {frame.frameIndex+1} · {frame.checkedPairs} جفت B-rep بررسی شد</b>{frame.unverifiedPartIds.length>0&&<p className="text-amber-700">قطعات بدون B-rep و خارج از بررسی دقیق: {frame.unverifiedPartIds.join("، ")}</p>}{frame.results.length===0?<p className="text-slate-500">در این فریم برخورد یا تماس ثبت نشد.</p>:frame.results.map((item,index)=><p key={item.firstId+"|"+item.secondId+"|"+index} className={item.kind==="calculation-error"?"text-amber-700":"text-rose-700"}>{item.firstId} ↔ {item.secondId} · {item.kind==="volume-interference"?"تداخل حجمی":item.kind==="geometric-contact"?"تماس هندسی":"خطای محاسبه"} · {item.minimumDistanceMm!==undefined?item.minimumDistanceMm.toFixed(4)+" mm":""}</p>)}</div>)}</div><p className="text-xs leading-5 text-amber-800">{tr("BVH برای غربال سریع مش است؛ Boolean Common در OCCT اشتراک B-rep قطعات انتخاب‌شده را محاسبه می‌کند. تماس هندسی و خطای محاسبه جداگانه گزارش می‌شوند. قطعات فاقد B-rep در بررسی دقیق شرکت نمی‌کنند.")}</p></section>
  </div>
  <section className="space-y-3 rounded border p-3"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{tr("Sketch و قیود پارامتریک")}</h3><input aria-label="نام اسکچ" className="min-h-10 min-w-0 flex-1 rounded border px-2" value={sketchName} onChange={e=>setSketchName(e.target.value)}/><button className="min-h-10 rounded bg-slate-800 px-3 text-sm text-white" onClick={createSketch}>{tr("اسکچ جدید")}</button><select aria-label="انتخاب اسکچ" className="min-h-10 rounded border px-2" value={activeId} onChange={e=>{setActiveId(e.target.value);setSketchPickMode(null);setPickedPointOne(null);setPickedPointTwo(null);setPickedSegmentOne(null);setPickedSegmentTwo(null);setConstraintFirstEntityId("");setConstraintSecondEntityId("");const found=sketches.find(s=>s.id===e.target.value);if(found)setSketchPlane(found.plane);}}><option value="">{tr("انتخاب")}</option>{sketches.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
   {active?<><div className="flex flex-wrap items-center gap-3"><label className="text-sm">{tr("صفحه")}<select aria-label="صفحه اسکچ" className="mr-2 min-h-10 rounded border px-2" value={sketchPlane} onChange={e=>setSketchPlane(e.target.value as "XY"|"XZ"|"YZ")}><option value="XY">XY</option><option value="XZ">XZ</option><option value="YZ">YZ</option></select></label><label className="text-sm">{tr("آفست صفحه mm")}<input aria-label="آفست صفحه اسکچ" className="mr-2 min-h-10 w-24 rounded border px-2" type="number" step="1" value={active.offsetMm||0} onChange={e=>onSketchesChange(sketches.map(s=>s.id===active.id?{...s,offsetMm:Number(e.target.value)}:s))}/></label><label className="text-sm">{tr("ابزار")}<select className="mr-2 min-h-10 rounded border px-2" value={mode} onChange={e=>setMode(e.target.value as "polyline"|"circle"|"ellipse")}><option value="polyline">{tr("پروفیل چندخطی")}</option><option value="circle">{tr("دایره")}</option><option value="ellipse">{tr("بیضی")}</option><option value="arc">{tr("قوس دایره‌ای")}</option><option value="spline">Spline</option></select></label><label className="text-sm">{mode==="ellipse"?"نیم‌محور بزرگ":"شعاع"} mm<input className="mr-2 min-h-10 w-24 rounded border px-2" type="number" min="1" value={radius} onChange={e=>setRadius(Math.max(1,Number(e.target.value)))}/></label>{mode==="arc"&&<><label className="text-sm">{tr("زاویه شروع °")}<input className="mr-2 min-h-10 w-20 rounded border px-2" type="number" value={arcStartDeg} onChange={e=>setArcStartDeg(Number(e.target.value))}/></label><label className="text-sm">{tr("زاویه پایان °")}<input className="mr-2 min-h-10 w-20 rounded border px-2" type="number" value={arcEndDeg} onChange={e=>setArcEndDeg(Number(e.target.value))}/></label><button className="min-h-10 rounded border px-3 text-sm" onClick={addArcEntity}>{tr("افزودن قوس")}</button></>}{mode==="spline"&&<div className="w-full"><textarea aria-label="نقاط کنترل Spline یا NURBS به صورت JSON" className="min-h-20 w-full rounded border p-2 font-mono text-xs" value={splineControlText} onChange={e=>setSplineControlText(e.target.value)}/><p className="mt-1 text-xs text-slate-500">Spline ساده: آرایه نقاط x/y. NURBS وزن‌دار: {"{ points, degree, knots, weights }"}؛ وزن‌ها باید مثبت و بردار گره با درجه و تعداد نقاط سازگار باشد.</p><button className="min-h-10 rounded border px-3 text-sm" onClick={addSplineEntity}>{tr("افزودن Spline")}</button></div>}{mode==="ellipse"&&<label className="text-sm">{tr("نیم‌محور کوچک mm")}<input className="mr-2 min-h-10 w-24 rounded border px-2" type="number" min="1" value={ellipseMinorRadius} onChange={e=>setEllipseMinorRadius(Math.max(1,Math.min(radius,Number(e.target.value))))}/></label>}<label className="text-sm">{dimensionKind==="angle"?tr("مقدار زاویه °"):tr("مقدار اندازه mm")}<input className="mr-2 min-h-10 w-28 rounded border px-2" type="number" min="0.001" step="0.1" value={dimensionMm} onChange={e=>setDimensionMm(Math.max(0.001,Number(e.target.value)))}/></label><label className="text-sm">{tr("نوع اندازه")}<select className="mr-2 min-h-10 rounded border px-2" value={dimensionKind} onChange={e=>setDimensionKind(e.target.value as CadDimension["kind"])}><option value="length">{tr("طول")}</option><option value="radius">{tr("شعاع")}</option><option value="diameter">{tr("قطر")}</option><option value="distance">{tr("فاصله دو نقطه")}</option><option value="horizontal-distance">{tr("فاصله افقی دو نقطه")}</option><option value="vertical-distance">{tr("فاصله عمودی دو نقطه")}</option><option value="angle">{tr("زاویه بین دو قطعه °")}</option></select></label><button className="min-h-10 rounded border px-3 text-sm" onClick={addDrivingDimension} disabled={dimensionKind==="angle"?(!pickedSegmentOne||!pickedSegmentTwo):["distance","horizontal-distance","vertical-distance"].includes(dimensionKind)?(!pickedPointOne||!pickedPointTwo):!constraintFirstEntity||(dimensionKind==="length"?!["polyline","arc","spline"].includes(constraintFirstEntity.kind):!["circle","ellipse","arc"].includes(constraintFirstEntity.kind))}>{tr("اعمال اندازه محرک")}</button><button className="min-h-10 rounded border px-3 text-sm" onClick={closeProfile}>{tr("بستن پروفیل")}</button></div>
    <svg viewBox="0 0 600 360" role="img" aria-label="صفحه ترسیم اسکچ" onClick={draw} className="w-full cursor-crosshair rounded border bg-slate-50"><defs><pattern id="cad-sketch-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#dbe3eb"/></pattern></defs><rect width="600" height="360" fill="url(#cad-sketch-grid)"/>{active.entities.map(v=>v.kind==="circle"?<circle key={v.id} cx={v.points[0]?.x} cy={v.points[0]?.y} r={v.radius} fill="none" stroke="#b7791f" strokeWidth="2"/>:v.kind==="ellipse"?<ellipse key={v.id} cx={v.points[0]?.x} cy={v.points[0]?.y} rx={v.radius} ry={v.minorRadius||v.radius} fill="none" stroke="#0f766e" strokeWidth="2"/>:<polyline key={v.id} points={sampleSketchEntity(v,96).map(p=>p.x+","+p.y).join(" ")+(v.closed&&v.points.length?" "+sampleSketchEntity(v,96)[0].x+","+sampleSketchEntity(v,96)[0].y:"")} fill="none" stroke={v.kind==="arc"?"#b45309":v.kind==="spline"?"#7c3aed":"#2563eb"} strokeWidth="2"/>)}{active.entities.flatMap(entity=>entity.kind==="arc"?(()=>{const pts=sampleSketchEntity(entity,128);return pts.length?[{entityId:entity.id,index:0,point:pts[0]},{entityId:entity.id,index:1,point:pts[pts.length-1]}]:[];})():entity.points.map((point,index)=>({entityId:entity.id,index,point}))).map(item=><circle key={item.entityId+"-point-"+item.index} cx={item.point.x} cy={item.point.y} r="3.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2"/>)}{pickedPointOne&&<circle cx={pickedPointOne.x} cy={pickedPointOne.y} r="7" fill="none" stroke="#16a34a" strokeWidth="2"/>}{pickedPointTwo&&<circle cx={pickedPointTwo.x} cy={pickedPointTwo.y} r="7" fill="none" stroke="#d97706" strokeWidth="2"/>}{pickedSegmentOne&&<line x1={pickedSegmentOne.start.x} y1={pickedSegmentOne.start.y} x2={pickedSegmentOne.end.x} y2={pickedSegmentOne.end.y} stroke="#16a34a" strokeWidth="4"/>}{pickedSegmentTwo&&<line x1={pickedSegmentTwo.start.x} y1={pickedSegmentTwo.start.y} x2={pickedSegmentTwo.end.x} y2={pickedSegmentTwo.end.y} stroke="#d97706" strokeWidth="4"/>}{(active.dimensions||[]).map(d=>{
      const entity=active.entities.find(item=>item.id===d.entityId),second=d.secondEntityId?active.entities.find(item=>item.id===d.secondEntityId):entity;
      if(!entity)return null;
      let firstPoint:{x:number;y:number}|undefined,secondPoint:{x:number;y:number}|undefined,angleArcPath:string|undefined,angleLabelPoint:{x:number;y:number}|undefined;
      const isAngle=d.kind==="angle";
      if(isAngle){
       const a=sketchSegment(entity,d.segmentIndex),b=sketchSegment(second,d.secondSegmentIndex);
       if(a&&b){
        const pairs=[{i:0,j:0},{i:0,j:1},{i:1,j:0},{i:1,j:1}].map(pair=>({...pair,distance:Math.hypot(a[pair.i].x-b[pair.j].x,a[pair.i].y-b[pair.j].y)})).sort((left,right)=>left.distance-right.distance);
        const nearest=pairs[0],center={x:(a[nearest.i].x+b[nearest.j].x)/2,y:(a[nearest.i].y+b[nearest.j].y)/2},aEnd=a[1-nearest.i],bEnd=b[1-nearest.j];
        const startAngle=Math.atan2(aEnd.y-center.y,aEnd.x-center.x),endAngle=Math.atan2(bEnd.y-center.y,bEnd.x-center.x);
        let sweep=endAngle-startAngle;while(sweep>Math.PI)sweep-=Math.PI*2;while(sweep< -Math.PI)sweep+=Math.PI*2;
        const radius=18,start={x:center.x+Math.cos(startAngle)*radius,y:center.y+Math.sin(startAngle)*radius},end={x:center.x+Math.cos(startAngle+sweep)*radius,y:center.y+Math.sin(startAngle+sweep)*radius};
        firstPoint=start;secondPoint=end;angleArcPath="M "+start.x+" "+start.y+" A "+radius+" "+radius+" 0 "+(Math.abs(sweep)>Math.PI?1:0)+" "+(sweep>=0?1:0)+" "+end.x+" "+end.y;
        angleLabelPoint={x:center.x+Math.cos(startAngle+sweep/2)*(radius+11),y:center.y+Math.sin(startAngle+sweep/2)*(radius+11)};
       }
      }else if(["distance","horizontal-distance","vertical-distance"].includes(d.kind)){
       firstPoint=sketchPoint(entity,d.pointIndex);secondPoint=sketchPoint(second,d.secondPointIndex);
      }else if(d.kind==="radius"||d.kind==="diameter"){
       const center=entity.points[0];if(center){const radius=entity.radius||0;firstPoint=d.kind==="radius"?center:{x:center.x-radius,y:center.y};secondPoint={x:center.x+radius,y:center.y};}
      }else{
       const segment=sketchSegment(entity,d.segmentIndex);
       if(segment){firstPoint=segment[0];secondPoint=segment[1];}
       else if(entity.kind==="circle"||entity.kind==="ellipse"){const center=entity.points[0];if(center){const radius=entity.radius||0;firstPoint={x:center.x-radius,y:center.y};secondPoint={x:center.x+radius,y:center.y};}}
       else{const points=sampleSketchEntity(entity,64);if(points.length>1){firstPoint=points[0];secondPoint=points[points.length-1];}}
      }
      if(!firstPoint||!secondPoint)return null;
      if(d.kind==="horizontal-distance")secondPoint={x:secondPoint.x,y:firstPoint.y};
      if(d.kind==="vertical-distance")secondPoint={x:firstPoint.x,y:secondPoint.y};
      const dx=secondPoint.x-firstPoint.x,dy=secondPoint.y-firstPoint.y,length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length;
      const offset=isAngle?18:12+(d.segmentIndex||0)%3*5,labelPoint=angleLabelPoint||{x:(firstPoint.x+secondPoint.x)/2+nx*offset,y:(firstPoint.y+secondPoint.y)/2+ny*offset};
      const valueLabel=isAngle?d.value.toFixed(1)+"°":d.value.toFixed(2)+" mm";
      const diag=active.solverStatus?.dimensionDiagnostics?.find(item=>item.dimensionId===d.id);
      const color=diag?.state==="violated"||diag?.state==="invalid"?"#dc2626":diag?.state==="redundant"?"#d97706":"#0f766e";
      return <g key={"dimension-"+d.id} pointerEvents="none">{angleArcPath?<path d={angleArcPath} fill="none" stroke={color} strokeWidth="1.4"/>:<line x1={firstPoint.x} y1={firstPoint.y} x2={secondPoint.x} y2={secondPoint.y} stroke={color} strokeWidth="1.2"/>}<line x1={firstPoint.x} y1={firstPoint.y} x2={firstPoint.x+nx*offset} y2={firstPoint.y+ny*offset} stroke={color} strokeWidth=".8"/><line x1={secondPoint.x} y1={secondPoint.y} x2={secondPoint.x+nx*offset} y2={secondPoint.y+ny*offset} stroke={color} strokeWidth=".8"/><rect x={labelPoint.x-34} y={labelPoint.y-10} width="68" height="19" rx="4" fill="#ffffff" stroke={color} strokeWidth=".9"/><text x={labelPoint.x} y={labelPoint.y+3.5} textAnchor="middle" fontSize="9" fontWeight="600" fill={color}>{valueLabel}</text></g>;
     })}{active.constraints.map((constraint,index)=>{
      const first=active.entities.find(entity=>entity.id===constraint.entityIds[0]),second=active.entities.find(entity=>entity.id===constraint.entityIds[1]);
      if(!first)return null;
      const pointKinds=["coincident","point-distance","x-distance","y-distance","midpoint","point-on-line","point-on-curve","point-on-circle","point-on-ellipse","lock-point"];
      const firstAnchor=pointKinds.includes(constraint.kind)?sketchPoint(first,constraint.pointIndex)||sketchAnchor(first):sketchAnchor(first);
      const secondAnchor=second?(pointKinds.includes(constraint.kind)?sketchPoint(second,constraint.secondPointIndex)||sketchAnchor(second):sketchAnchor(second)):undefined;
      const x=secondAnchor?(firstAnchor.x+secondAnchor.x)/2:firstAnchor.x,y=(secondAnchor?(firstAnchor.y+secondAnchor.y)/2:firstAnchor.y)-14-(index%3)*10;
      const state=constraintState(constraint.id),color=state==="violated"||state==="invalid"?"#dc2626":state==="redundant"?"#d97706":"#1d4ed8",label=constraintShortLabel(constraint.kind);
      return <g key={"constraint-"+constraint.id} pointerEvents="none"><rect x={x-17} y={y-9} width="34" height="17" rx="8" fill="#ffffff" stroke={color} strokeWidth="1"/><text x={x} y={y+3} textAnchor="middle" fontSize="8.5" fontWeight="700" fill={color}>{label}</text></g>;
     })}</svg>
    <div className="grid grid-cols-1 gap-2 rounded border bg-slate-50 p-2 sm:grid-cols-2"><label className="text-xs">{tr("هندسه اول برای قید")}<select aria-label="هندسه اول برای قید" className="mt-1 min-h-9 w-full rounded border px-2" value={constraintFirstEntity?.id||""} onChange={e=>setConstraintFirstEntityId(e.target.value)}>{active.entities.map(entity=><option key={entity.id} value={entity.id}>{entity.kind} · {entity.id.slice(0,8)}</option>)}</select></label><label className="text-xs">{tr("هندسه دوم برای قیدهای دوگانه")}<select aria-label="هندسه دوم برای قید" className="mt-1 min-h-9 w-full rounded border px-2" value={constraintSecondEntity?.id||""} onChange={e=>setConstraintSecondEntityId(e.target.value)}><option value="">{tr("انتخاب هندسه دوم")}</option>{active.entities.filter(entity=>entity.id!==constraintFirstEntity?.id).map(entity=><option key={entity.id} value={entity.id}>{entity.kind} · {entity.id.slice(0,8)}</option>)}</select></label></div><div className="space-y-2 rounded border bg-slate-50 p-2">
     <b className="text-xs">{tr("انتخاب مستقیم نقطه و قطعه از صفحه ترسیم")}</b>
     <div className="flex flex-wrap gap-2">
      <button type="button" className="min-h-9 rounded border px-2 text-xs" onClick={()=>setSketchPickMode("point-1")}>{tr("انتخاب نقطه اول")}</button>
      <button type="button" className="min-h-9 rounded border px-2 text-xs" onClick={()=>setSketchPickMode("point-2")}>{tr("انتخاب نقطه دوم")}</button>
      <button type="button" className="min-h-9 rounded border px-2 text-xs" onClick={()=>setSketchPickMode("segment-1")}>{tr("انتخاب قطعه اول")}</button>
      <button type="button" className="min-h-9 rounded border px-2 text-xs" onClick={()=>setSketchPickMode("segment-2")}>{tr("انتخاب قطعه دوم")}</button>
      <button type="button" className="min-h-9 rounded border px-2 text-xs" onClick={()=>{setPickedPointOne(null);setPickedPointTwo(null);setPickedSegmentOne(null);setPickedSegmentTwo(null);setSketchPickMode(null);}}>{tr("پاک‌کردن انتخاب‌ها")}</button>
     </div>
     <p className="text-xs text-slate-600">{sketchPickMode?tr("اکنون روی نقطه یا قطعه موردنظر در صفحه ترسیم کلیک کنید."):tr("نقطه‌ها و قطعه‌های انتخاب‌شده با حلقه یا خط رنگی مشخص می‌شوند.")}</p>
     <div className="grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
      <span>{tr("نقطه اول")}: {pickedPointOne?pickedPointOne.entityId.slice(0,8)+" · "+pickedPointOne.index:tr("انتخاب نشده")}</span>
      <span>{tr("نقطه دوم")}: {pickedPointTwo?pickedPointTwo.entityId.slice(0,8)+" · "+pickedPointTwo.index:tr("انتخاب نشده")}</span>
      <span>{tr("قطعه اول")}: {pickedSegmentOne?pickedSegmentOne.entityId.slice(0,8)+" · "+pickedSegmentOne.index:tr("انتخاب نشده")}</span>
      <span>{tr("قطعه دوم")}: {pickedSegmentTwo?pickedSegmentTwo.entityId.slice(0,8)+" · "+pickedSegmentTwo.index:tr("انتخاب نشده")}</span>
     </div>
    </div><div className="flex flex-wrap gap-2">{relations.map(r=><button key={r.value} className="min-h-9 rounded border px-2 text-xs" onClick={()=>addConstraint(r.value)}>{r.label}</button>)}</div>
    <button type="button" className="min-h-9 rounded border border-emerald-700 px-3 text-xs text-emerald-800" onClick={downloadSketchDxf}>{tr("خروجی DXF اسکچ")}</button>
    <p className="text-xs text-slate-600">محدوده ترسیم ۶۰۰×۳۶۰ میلی‌متر · هر واحد ترسیم برابر ۱ mm · هندسه {active.entities.length} · قید {active.constraints.length} · اندازه محرک {(active.dimensions||[]).length} · وضعیت: {active.solverStatus?.message||"حل‌گر اجرا نشده"}</p>
    {active.solverStatus&&<p className="text-xs text-slate-500">وضعیت: {active.solverStatus.state==="fully-constrained"?"کاملاً مقید":active.solverStatus.state==="under-constrained"?"دارای درجات آزادی":active.solverStatus.state==="over-constrained"?"دارای قیود افزونه":"ناسازگار / حل‌نشده"} · درجات آزادی: {active.solverStatus.degreesOfFreedom} · رتبه ژاکوبین: {active.solverStatus.jacobianRank}/{active.solverStatus.equationCount} · باقیمانده: {active.solverStatus.residual.toExponential(2)} · تکرار: {active.solverStatus.iterations} · معادلات افزونه: {active.solverStatus.redundantEquations||0} · وضعیت تکینگی: {active.solverStatus.singularity||"نامشخص"} · نسبت شرط: {active.solverStatus.conditionRatio?.toExponential(2)||"—"}</p>}
    {(active.solverStatus?.constraintDiagnostics?.length||0)>0&&<div className="space-y-1 rounded border p-2"><b className="text-xs">{tr("گزارش تشخیصی قیود")}</b>{active.solverStatus!.constraintDiagnostics!.map(item=><div key={item.constraintId} className="flex flex-wrap items-center justify-between gap-2 border-t py-1 text-xs"><span className="font-medium">{item.kind} · {item.constraintId}</span><span className={item.state==="satisfied"?"text-emerald-700":item.state==="redundant"?"text-amber-700":"text-rose-700"}>{item.state==="satisfied"?"برقرار":item.state==="redundant"?"افزونه":item.state==="invalid"?"نامعتبر":"نقض‌شده"} · {item.residual.toExponential(2)}</span><span className="w-full text-slate-500">{item.message}</span></div>)}</div>}
    {(active.solverStatus?.dimensionDiagnostics?.length||0)>0&&<div className="space-y-1 rounded border p-2"><b className="text-xs">{tr("گزارش اندازه‌های محرک")}</b>{active.solverStatus!.dimensionDiagnostics!.map(item=><div key={item.dimensionId} className="flex justify-between gap-2 text-xs"><span>{item.dimensionId}</span><span className={item.state==="satisfied"?"text-emerald-700":"text-rose-700"}>{item.state==="satisfied"?"برقرار":item.state==="redundant"?"افزونه":item.state==="invalid"?"نامعتبر":"نقض‌شده"} · {item.residual.toExponential(2)}</span></div>)}</div>}
    {(active.dimensions||[]).length>0&&<div className="space-y-2 rounded border p-2"><b className="text-xs">{tr("اندازه‌های محرک قابل ویرایش")}</b>{(active.dimensions||[]).map(d=><div key={d.id} className="flex items-center gap-2 text-xs"><span className="min-w-16">{d.kind==="length"?"طول":d.kind==="radius"?"شعاع":d.kind==="diameter"?"قطر":d.kind==="angle"?"زاویه":d.kind==="distance"?"فاصله":d.kind==="horizontal-distance"?"فاصله افقی":"فاصله عمودی"} · {active.entities.find(e=>e.id===d.entityId)?.kind==="circle"?"دایره":"پروفیل"}</span><input aria-label="ویرایش مقدار اندازه" type="number" min="0.001" step="0.1" className="min-h-9 w-28 rounded border px-2" value={d.value} onChange={e=>updateDrivingDimension(d.id,Number(e.target.value))}/><span>mm</span><button className="rounded border px-2 py-1" onClick={()=>removeDrivingDimension(d.id)}>{tr("حذف")}</button></div>)}</div>}
    <div className="rounded border-t pt-3"><b className="text-sm">{tr("تبدیل پروفیل به حجم سه‌بعدی")}</b><div className="mt-2 flex flex-wrap gap-2"><input aria-label="نام قطعه حجمی" className="min-h-10 min-w-0 flex-1 rounded border px-2" value={solidName} onChange={e=>setSolidName(e.target.value)}/><select aria-label="نوع ساخت حجم" className="min-h-10 rounded border px-2" value={solidOperation} onChange={e=>setSolidOperation(e.target.value as "extrude"|"revolve")}><option value="extrude">{tr("اکسترود")}</option><option value="revolve">{tr("دوران زاویه‌ای")}</option></select>{solidOperation==="extrude"?<input aria-label="عمق اکسترود" type="number" min="1" className="min-h-10 w-24 rounded border px-2" value={solidDepth} onChange={e=>setSolidDepth(Math.max(1,Number(e.target.value)))}/>:<input aria-label="زاویه دوران" title="زاویه دوران برحسب درجه" type="number" min="1" max="360" className="min-h-10 w-24 rounded border px-2" value={revolveAngleDeg} onChange={e=>setRevolveAngleDeg(Math.min(360,Math.max(1,Number(e.target.value)||1)))}/>}<button className="rounded bg-amber-700 px-3 text-sm text-white" disabled={!active.entities.some(e=>e.closed)} onClick={makeSolid}>{tr("ساخت حجم پشتیبان")}</button><button className="rounded bg-slate-900 px-3 text-sm text-white" disabled={!active.entities.some(e=>e.closed)||occtBusy} onClick={makeOcctSolid}>{occtBusy?"در حال ساخت با OCCT…":`ساخت حجم دقیق با OCCT · ${solidOperation==="extrude"?"اکسترود":`دوران ${revolveAngleDeg}°`}`}</button></div><p className="mt-1 text-xs text-slate-500">{tr("حجم پشتیبان حفظ شده است؛ OCCT اکسترود و دوران با زاویه قابل تنظیم را با حلقه‌های داخلی برای ایجاد سوراخ و پروفیل چندحلقه‌ای در همان نمای سه‌بعدی می‌سازد.")}</p>{occtMessage&&<p role="status" className="text-xs text-slate-700">{occtMessage}</p>}</div>
   </>:<p className="text-sm text-slate-500">{tr("یک اسکچ جدید ایجاد کنید.")}</p>}
  </section>
 </section>;
}
