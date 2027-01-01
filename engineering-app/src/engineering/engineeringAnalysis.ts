import { getProjectParameterIssues, resolveProjectParameterValues, type EngineeringProjectModel, type EngineeringInputEvidence } from "./engineeringProjectModel";
import { isPersonRatedLiftSystem, liftDesignEngine, resolveLiftRatedLoad, type LiftDesignInput } from "./liftDesignEngine";
import { calculateEscalator, type EscalatorInput } from "./escalatorDesignEngine";
import { isManufacturerEvidenceVerified } from "./manufacturerEvidence";
import { MANUFACTURER_REFERENCE_CATALOG } from "./manufacturerReferenceCatalog";
import { calculateTractionDriveModel } from "./tractionDriveCalculation";

export type EngineeringMetric={label:string;value:number;unit:string;precision?:number;note?:string};
export type EngineeringEvidenceSummary={total:number;verified:number;unverified:number;stale:number;rejected:number;unverifiedKeys:string[]};
export type EngineeringAnalysis={sourceRevision:number;metrics:EngineeringMetric[];warnings:string[];assumptions:string[];evidenceSummary:EngineeringEvidenceSummary};

export type EngineeringSafetyChecklistItem={key:string;label:string};
export function getEngineeringSafetyChecklist(project:EngineeringProjectModel):EngineeringSafetyChecklistItem[]{
 if(project.equipmentType==="escalator")return [
  {key:"safety.escalatorEmergencyStop",label:"کلیدهای توقف اضطراری و مدار توقف پله‌برقی"},
  {key:"safety.escalatorBrake",label:"گواهی و آزمون ترمز پله‌برقی و مسافت توقف"},
  {key:"safety.escalatorHandrail",label:"کنترل اختلاف سرعت هندریل و پله"},
  {key:"safety.escalatorComb",label:"شانه‌ها، کلیدهای ایمنی و حفاظت نقاط گیرکردن"},
  {key:"safety.escalatorSkirt",label:"فاصله دامن، deflector و حفاظت کناره‌ها"},
  {key:"safety.escalatorStepChain",label:"زنجیر پله، کشش و آزمون شکست/شل‌شدگی"},
  {key:"safety.escalatorAccess",label:"حفاظت دسترسی، علائم و روش توقف اضطراری"}
 ];
 const common:EngineeringSafetyChecklistItem[]=[
  {key:"safety.governor",label:"گواهی و آزمون گاورنر سرعت"},
  {key:"safety.safetyGear",label:"ظرفیت، سازگاری و آزمون پاراشوت/سیفتی‌گیر"},
  {key:"safety.machineBrake",label:"گشتاور نامی و آزمون ترمز ماشین"},
  {key:"safety.buffers",label:"مشخصات، کورس و انرژی ضربه‌گیرها"},
  {key:"safety.doorLocks",label:"آزمون قفل و اینترلاک درب طبقات و کابین"},
  {key:"safety.finalLimits",label:"کلیدهای حد نهایی، توقف و مدارهای ایمنی"},
  {key:"safety.emergencyRescue",label:"روش نجات اضطراری، برق پشتیبان و ارتباط"},
  {key:"safety.loadTest",label:"گزارش آزمون بار، بازرسی و راه‌اندازی"}
 ];
 return (project.parameters as LiftDesignInput).drive==="hydraulic"
  ?[...common,{key:"safety.hydraulicRuptureValve",label:"شیر ترکیدگی/پاراشوت هیدرولیک و آزمون عملکرد"},{key:"safety.cylinderAnchorage",label:"مهار جک، اتصالات و پایداری نصب"},{key:"safety.hydraulicPressure",label:"حد فشار، شیر اطمینان و حفاظت اضافه‌فشار"},{key:"safety.oilLeak",label:"آزمون نشتی، شیلنگ‌ها و کنترل وضعیت روغن"}]
  :[...common,{key:"safety.traction",label:"محاسبه و آزمون کشش طناب، فلکه و سرطناب"}];
}
export const DEFAULT_ADVANCED_ANALYSIS_INPUTS:Record<string,number>={
 motorRpm:1500,accelerationMs2:.8,decelerationMs2:1,
 movingMassKg:2500,driveEfficiency:.85,handrailSpeedMs:.5,populationServed:300,peakDemandPercent:.12,carLoadFactor:.8,doorCycleSeconds:8,passengerTransferSeconds:1.2,floorStopTimeSeconds:2,numberOfLifts:1,stepOccupancyFactor:.65,
 railSupportSpacingMm:0,railDesignLateralLoadN:0,railSectionModulusMm3:0,railSecondMomentMm4:0,railElasticModulusMPa:210000,railYieldStrengthMPa:0,railAllowableDeflectionMm:0,
 trussSupportSpanMm:0,trussDesignLoadN:0,trussSectionModulusMm3:0,trussSecondMomentMm4:0,trussElasticModulusMPa:210000,trussYieldStrengthMPa:0,trussAllowableDeflectionMm:0
};
const g=9.80665;
const metric=(label:string,value:number,unit:string,precision=2,note?:string):EngineeringMetric=>({label,value:Number.isFinite(value)?value:0,unit,precision,note});

function readInput(inputs:Record<string,number>,key:string,warnings:string[],min:number,max:number,integer=false,invalidKeys?:Set<string>):number{
 const fallback=DEFAULT_ADVANCED_ANALYSIS_INPUTS[key]??0,raw=inputs[key];
 if(raw===undefined||raw===null)return fallback;
 const value=Number(raw);
 if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value))){
  warnings.push("ورودی "+key+" خارج از محدوده معتبر است؛ مقدار پیش‌فرض صرفاً برای برآورد مقدماتی استفاده شد.");
  invalidKeys?.add(key);
  return fallback;
 }
 return value;
}

function buildEvidenceSummary(project:EngineeringProjectModel,values:Record<string,number>,invalidKeys:Set<string>):EngineeringEvidenceSummary{
 const entries=Object.entries(values),summary:EngineeringEvidenceSummary={total:entries.length,verified:0,unverified:0,stale:0,rejected:0,unverifiedKeys:[]};
 for(const [key,value] of entries){
  const evidence=project.analysisInputEvidence?.[key] as EngineeringInputEvidence|undefined;
  if(invalidKeys.has(key)){summary.unverified++;summary.unverifiedKeys.push(key);continue;}
  if(evidence?.status==="rejected"){summary.rejected++;summary.unverifiedKeys.push(key);continue;}
  if(evidence?.status==="verified"&&evidence.verifiedValue!==value){summary.stale++;summary.unverifiedKeys.push(key);continue;}
  if(isManufacturerEvidenceVerified(evidence)&&evidence?.verifiedValue===value){summary.verified++;continue;}
  summary.unverified++;summary.unverifiedKeys.push(key);
 }
 return summary;
}

function evidenceValuesForElevator(project:EngineeringProjectModel,p:LiftDesignInput,inputs:Record<string,number>,hydraulic:boolean):Record<string,number>{
 const ratedLoad=resolveLiftRatedLoad(p).ratedLoadKg;
 const modelValues:Record<string,number>={
  "model.carMassKg":p.carMassKg,"model.travelMm":p.travelMm,"model.speedMs":p.speedMs,"model.efficiency":p.efficiency
 };
 if(isPersonRatedLiftSystem(p.system))modelValues["model.ratedPersons"]=p.ratedPersons;else modelValues["model.ratedLoadKg"]=ratedLoad;
 if(!hydraulic)modelValues["model.balanceFactor"]=p.balanceFactor;
 const trafficKeys=isPersonRatedLiftSystem(p.system)?["populationServed","peakDemandPercent","carLoadFactor","doorCycleSeconds","passengerTransferSeconds","floorStopTimeSeconds","numberOfLifts"]:[];
 const keys=["accelerationMs2","decelerationMs2","railSupportSpacingMm","railDesignLateralLoadN","railSectionModulusMm3","railSecondMomentMm4","railElasticModulusMPa","railYieldStrengthMPa","railAllowableDeflectionMm",...trafficKeys];
 const defaults:Record<string,number>={...DEFAULT_ADVANCED_ANALYSIS_INPUTS};
 for(const key of keys)modelValues[key]=inputs[key]??defaults[key]??0;
 if(hydraulic){
  const cylinderCatalog=MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===p.hydraulicCylinderCatalogId);
  const catalogValue=(label:string)=>{const value=cylinderCatalog?.values.find(item=>item.label===label)?.value;return typeof value==="number"?value:undefined;};
  const central:Record<string,number|undefined>={
   hydraulicCylinderCount:p.hydraulicCylinderCount,hydraulicCylinderBoreMm:p.hydraulicCylinderBoreMm??catalogValue("Cylinder outer diameter"),hydraulicRodDiameterMm:p.hydraulicRodDiameterMm??catalogValue("Ram diameter"),
   hydraulicCylinderStrokeMm:p.hydraulicCylinderStrokeMm,hydraulicRopingRatio:p.hydraulicRopingRatio,hydraulicCylinderXmm:p.hydraulicCylinderXmm,
   hydraulicCylinderYmm:p.hydraulicCylinderYmm,hydraulicCylinderSpacingMm:p.hydraulicCylinderSpacingMm,
   hydraulicCylinderUnsupportedLengthMm:p.hydraulicCylinderUnsupportedLengthMm,hydraulicCylinderEndConditionFactor:p.hydraulicCylinderEndConditionFactor,
   hydraulicCylinderElasticModulusMPa:p.hydraulicCylinderElasticModulusMPa,hydraulicCylinderYieldStrengthMPa:p.hydraulicCylinderYieldStrengthMPa,
   hydraulicPumpEfficiency:p.hydraulicPumpEfficiency,hydraulicMaxPressureBar:p.hydraulicMaxPressureBar,hydraulicMotorRpm:p.hydraulicMotorRpm,
   hydraulicPowerUnitXmm:p.hydraulicPowerUnitXmm,hydraulicPowerUnitYmm:p.hydraulicPowerUnitYmm,hydraulicPipeInnerDiameterMm:p.hydraulicPipeInnerDiameterMm
  };
  for(const [key,value] of Object.entries(central))modelValues["model."+key]=value??0;
 }
 if(!hydraulic){
  const central:Record<string,number|undefined>={tractionRopeCount:p.tractionRopeCount,tractionRopeDiameterMm:p.tractionRopeDiameterMm,tractionSheaveGrooveCount:p.tractionSheaveGrooveCount,tractionRopeSpacingMm:p.tractionRopeSpacingMm,tractionRopeMinimumClearanceMm:p.tractionRopeMinimumClearanceMm,tractionRopeAnchorClearanceMm:p.tractionRopeAnchorClearanceMm,tractionRopeAnchorWidthMm:p.tractionRopeAnchorWidthMm,tractionRopeAnchorDepthMm:p.tractionRopeAnchorDepthMm,tractionRopeAnchorHeightMm:p.tractionRopeAnchorHeightMm,tractionSheaveFaceWidthMm:p.tractionSheaveFaceWidthMm,tractionRopeLinearMassKgPerM:p.tractionRopeLinearMassKgPerM,tractionRopeMinimumBreakingLoadKN:p.tractionRopeMinimumBreakingLoadKN,tractionSheaveDiameterMm:p.tractionSheaveDiameterMm,tractionGrooveFrictionCoefficient:p.tractionGrooveFrictionCoefficient,tractionWrapAngleDeg:p.tractionWrapAngleDeg,tractionSuspensionRatio:p.tractionSuspensionRatio,tractionRopeDynamicFactor:p.tractionRopeDynamicFactor,tractionRopeTerminationEfficiency:p.tractionRopeTerminationEfficiency,tractionMachineRatedRpm:p.tractionMachineRatedRpm,tractionMachineRatedPowerKw:p.tractionMachineRatedPowerKw,tractionMachineRatedTorqueNm:p.tractionMachineRatedTorqueNm};
  for(const [key,value] of Object.entries(central))modelValues["model."+key]=value??0;
 }
 for(const item of getEngineeringSafetyChecklist(project))modelValues[item.key]=1;
 return modelValues;
}

function evidenceValuesForEscalator(project:EngineeringProjectModel,p:EscalatorInput,inputs:Record<string,number>):Record<string,number>{
 const values:Record<string,number>={"model.riseMm":p.riseMm,"model.inclinationDeg":p.inclinationDeg,"model.stepWidthMm":p.stepWidthMm,"model.stepPitchMm":p.stepPitchMm,"model.speedMs":p.speedMs};
 for(const key of ["movingMassKg","driveEfficiency","motorRpm","decelerationMs2","handrailSpeedMs","stepOccupancyFactor","trussSupportSpanMm","trussDesignLoadN","trussSectionModulusMm3","trussSecondMomentMm4","trussElasticModulusMPa","trussYieldStrengthMPa","trussAllowableDeflectionMm"])values[key]=inputs[key]??DEFAULT_ADVANCED_ANALYSIS_INPUTS[key]??0;
 for(const item of getEngineeringSafetyChecklist(project))values[item.key]=1;
 return values;
}

type AnalysisInputReader=(key:string,min:number,max:number,integer?:boolean)=>number;

function evaluateSimpleBeamCheck(label:string,keys:{span:string;load:string;sectionModulus:string;secondMoment:string;elasticModulus:string;yieldStrength:string;allowableDeflection:string},read:AnalysisInputReader,warnings:string[],assumptions:string[]):EngineeringMetric[]{
 const span=read(keys.span,0,50000),load=read(keys.load,0,1e9),sectionModulus=read(keys.sectionModulus,0,1e12),secondMoment=read(keys.secondMoment,0,1e15),elasticModulus=read(keys.elasticModulus,1,500000),yieldStrength=read(keys.yieldStrength,0,3000),allowableDeflection=read(keys.allowableDeflection,0,1000);
 if(span<=0||load<=0||sectionModulus<=0||secondMoment<=0||yieldStrength<=0||allowableDeflection<=0){
  warnings.push("بررسی سازه‌ای "+label+" انجام نشد؛ دهانه، بار طراحی، مدول مقطع، ممان دوم سطح، تنش تسلیم و حد خیز باید از نقشه/گواهی ماده/معیار پروژه ثبت شوند.");
  return [];
 }
 const moment=load*span/4,stress=moment/sectionModulus,deflection=load*Math.pow(span,3)/(48*elasticModulus*secondMoment),stressUtilization=stress/yieldStrength,deflectionUtilization=deflection/allowableDeflection;
 if(stressUtilization>1)warnings.push("تنش خمشی غربالگری "+label+" از تنش تسلیم ورودی بیشتر است؛ مقطع یا بارگذاری باید بازنگری شود.");
 if(deflectionUtilization>1)warnings.push("خیز محاسبه‌شده "+label+" از حد مجاز واردشده بیشتر است.");
 assumptions.push("بررسی "+label+" فقط مدل تیر دوسر ساده با بار متمرکز در وسط دهانه است؛ اتصال واقعی، بار گسترده، پیچش، کمانش موضعی، خستگی، توزیع بار بین قطعات و الزامات استاندارد در این مدل نیست.");
 return [
  metric("بار طراحی ورودی "+label,load,"N",0),metric("لنگر خمشی بیشینه "+label,moment/1000,"N·m",2),metric("تنش خمشی غربالگری "+label,stress,"MPa",2),
  metric("خیز نظری "+label,deflection,"mm",3),metric("نسبت تنش به تسلیم "+label,stressUtilization,"—",3),metric("نسبت خیز به حد مجاز "+label,deflectionUtilization,"—",3)
 ];
}

function evaluateHydraulicCylinderBuckling(forcePerCylinderN:number,read:AnalysisInputReader,warnings:string[],assumptions:string[],cylinderCatalog?:typeof MANUFACTURER_REFERENCE_CATALOG[number]):EngineeringMetric[]{
 const rodDiameter=read("hydraulicRodDiameterMm",0,500),unsupportedLength=read("hydraulicCylinderUnsupportedLengthMm",0,50000),endFactor=read("hydraulicCylinderEndConditionFactor",.5,2),elasticModulus=read("hydraulicCylinderElasticModulusMPa",1,500000),yieldStrength=read("hydraulicCylinderYieldStrengthMPa",0,3000);
 if(rodDiameter<=0||unsupportedLength<=0||yieldStrength<=0||forcePerCylinderN<=0){
  warnings.push("کمانش میله پیستون هیدرولیک محاسبه نشد؛ قطر میله، طول آزاد بدون مهار، شرایط انتهایی و تنش تسلیم باید از نقشه و گواهی ماده ثبت شوند.");
  return [];
 }
 const catalogNumber=(label:string):number|undefined=>{
  const value=cylinderCatalog?.values.find(item=>item.label===label)?.value;
  return typeof value==="number"&&Number.isFinite(value)&&value>0?value:undefined;
 };
 const catalogRamDiameter=catalogNumber("Ram diameter");
 if(catalogRamDiameter!==undefined&&Math.abs(catalogRamDiameter-rodDiameter)>0.1){
  warnings.push("قطر میله واردشده با قطر میله رکورد کاتالوگ جک یکسان نیست؛ خواص مقطع کاتالوگی برای کمانش قابل استفاده نیستند.");
  return [];
 }
 const catalogSectionArea=catalogNumber("Ram structural section area A1");
 const catalogSecondMoment=catalogNumber("Ram second moment of area J");
 const area=catalogSectionArea??Math.PI/4*rodDiameter**2;
 const secondMoment=catalogSecondMoment??Math.PI/64*rodDiameter**4;
 const effectiveLength=endFactor*unsupportedLength;
 const criticalLoad=Math.PI**2*elasticModulus*secondMoment/(effectiveLength**2),compressiveStress=forcePerCylinderN/area,bucklingRatio=criticalLoad/forcePerCylinderN,yieldUtilization=compressiveStress/yieldStrength;
 if(bucklingRatio<=1)warnings.push("بار بحرانی اویلر جک هیدرولیک از نیروی فشاری محاسبه‌شده بیشتر نیست؛ طراحی جک باید بازنگری شود.");
 if(yieldUtilization>1)warnings.push("تنش فشاری نظری جک هیدرولیک از تنش تسلیم ورودی بیشتر است.");
 assumptions.push(catalogSectionArea!==undefined&&catalogSecondMoment!==undefined
  ?"کمانش جک با خواص مقطع منتشرشده سازنده (A1 و J) و مدل ستون اویلر ایده‌آل محاسبه شده است؛ رزوه، خروج از مرکز، راهنمایی، تماس آب‌بند، خستگی و عیوب ساخت لحاظ نشده‌اند."
  :"کمانش جک با فرض مقطع دایره‌ای توپر و مدل ستون اویلر ایده‌آل محاسبه شده است؛ برای میله توخالی باید خواص مقطع حلقوی یا داده سازنده ثبت شود؛ رزوه، خروج از مرکز، راهنمایی، تماس آب‌بند، خستگی و عیوب ساخت لحاظ نشده‌اند.");
 return [metric("بار بحرانی اویلر هر جک",criticalLoad/1000,"kN",2),metric("تنش فشاری نظری هر جک",compressiveStress,"MPa",2),metric("نسبت بار بحرانی به نیروی جک",bucklingRatio,"—",3),metric("نسبت تنش به تسلیم جک",yieldUtilization,"—",3)];
}

function finalize(project:EngineeringProjectModel,metrics:EngineeringMetric[],warnings:string[],assumptions:string[],evidenceValues:Record<string,number>,invalidKeys:Set<string>):EngineeringAnalysis{
 const evidenceSummary=buildEvidenceSummary(project,evidenceValues,invalidKeys);
 if(evidenceSummary.unverified>0||evidenceSummary.stale>0||evidenceSummary.rejected>0)warnings.push("مدارک منبع برای "+evidenceSummary.verified+" از "+evidenceSummary.total+" ورودی محاسباتی با مقدار فعلی تطبیق و تأیید نشده‌اند؛ خروجی‌ها مقدماتی باقی می‌مانند.");
 if(evidenceSummary.stale>0)warnings.push(evidenceSummary.stale+" مدرک پس از تغییر مقدار ورودی منسوخ شده است و باید دوباره بازبینی شود.");
 if(evidenceSummary.rejected>0)warnings.push(evidenceSummary.rejected+" ورودی دارای مدرک ردشده است و نباید مبنای طراحی قرار گیرد.");
 assumptions.push("تأیید مدرک فقط وقتی معتبر است که منبع، عنوان، بازنگری، تاریخ، بازبین و مقدار عددیِ همان نسخه ورودی ثبت شده باشند.");
 assumptions.push("چک‌لیست ایمنی فقط ثبت و ردیابی مدارک آزمون و بازبینی است؛ تکمیل آن به‌تنهایی اثبات انطباق استاندارد یا ایمنی دستگاه نیست.");
 return {sourceRevision:project.revision,metrics,warnings,assumptions,evidenceSummary};
}

export function calculateAdvancedEngineering(project:EngineeringProjectModel):EngineeringAnalysis{
 const inputs=project.analysisInputs||{},warnings:string[]=[],assumptions:string[]=[],invalidInputKeys=new Set<string>();
 const read=(key:string,min:number,max:number,integer=false)=>readInput(inputs,key,warnings,min,max,integer,invalidInputKeys);
 const parameterIssues=getProjectParameterIssues(project);
 for(const issue of parameterIssues)warnings.push("پارامتر "+issue.parameter+" اعمال نشد: "+issue.message);
 assumptions.push("خروجی این تحلیل از نسخه "+project.revision+" مدل مرکزی و پارامترهای حل‌شده همان نسخه مشتق شده است.");
 if(project.equipmentType==="elevator"){
  const p=resolveProjectParameterValues(project) as LiftDesignInput;
  const acc=read("accelerationMs2",.01,10);
  const baseValidation=liftDesignEngine(p,acc);
  for(const error of baseValidation.errors)warnings.push("ورودی پایه آسانسور نامعتبر است: "+error);
  for(const warning of baseValidation.warnings)if(!(p.drive==="hydraulic"&&warning.includes("dedicated hydraulic analysis")))warnings.push(warning);
  const ratedLoad=resolveLiftRatedLoad(p).ratedLoadKg,travel=p.travelMm/1000,efficiency=Math.max(.01,Math.min(1,p.efficiency));
  const personRated=isPersonRatedLiftSystem(p.system);
  const population=personRated?read("populationServed",1,1000000,true):0,peakDemand=personRated?read("peakDemandPercent",0,1):0,loadFactor=personRated?read("carLoadFactor",.1,1):0;
  const doorCycle=personRated?read("doorCycleSeconds",0,120):0,transfer=personRated?read("passengerTransferSeconds",0,60):0,stopTime=personRated?read("floorStopTimeSeconds",0,60):0,liftCount=personRated?read("numberOfLifts",1,100,true):1;
  const decel=read("decelerationMs2",.01,10);
  const accelDistance=p.speedMs*p.speedMs/(2*acc),stopDistance=p.speedMs*p.speedMs/(2*decel);
  const passengersPerTrip=personRated?Math.max(1,p.ratedPersons*loadFactor):0,expectedStops=personRated?Math.max(0,p.floors*(1-Math.pow(1-1/Math.max(1,p.floors),passengersPerTrip))):0;
  const averageReversalHeight=personRated?travel*passengersPerTrip/(passengersPerTrip+1):0,cruiseDistance=personRated?Math.max(0,2*averageReversalHeight-accelDistance-stopDistance):0;
  const travelRoundTrip=personRated?2*(accelDistance+stopDistance)+cruiseDistance/Math.max(.01,p.speedMs):2*(accelDistance+stopDistance)+travel/Math.max(.01,p.speedMs);
  const roundTrip=travelRoundTrip+expectedStops*(stopTime+transfer)+doorCycle*2,interval=roundTrip/liftCount;
  const handlingPerFiveMinutes=personRated?300*passengersPerTrip/Math.max(1,roundTrip):0,handlingPercent=personRated?handlingPerFiveMinutes/population*100:0,peakRequired=personRated?population*peakDemand:0;
  if(personRated&&handlingPercent<peakDemand*100)warnings.push("ظرفیت جابه‌جایی پنج‌دقیقه‌ای ساده‌شده از تقاضای اوج ورودی کمتر است؛ تعداد آسانسورها، ظرفیت کابین، سرعت یا الگوی ترافیک باید بازنگری شود.");
  const trafficMetrics:EngineeringMetric[]=personRated?[
   metric("تعداد توقف مورد انتظار در سفر",expectedStops,"stops",1),metric("زمان سفر رفت‌وبرگشت تخمینی",roundTrip,"s",1),metric("فاصله زمانی اعزام گروه",interval,"s",1),metric("ظرفیت جابه‌جایی پنج‌دقیقه‌ای",handlingPerFiveMinutes*12,"persons/h",0),metric("تقاضای اوج پنج‌دقیقه‌ای",peakRequired,"persons",0)
  ]:[];
  if(p.drive==="hydraulic"){
   const hydraulicValue=(key:string,value:number|undefined,min:number,max:number,integer=false):number|undefined=>{
    let resolved=value;
    if(resolved===undefined&&inputs[key]!==undefined){
     warnings.push("ورودی قدیمی "+key+" از تحلیل پروژه خوانده شد؛ برای تثبیت مدل، آن را به مدل مرکزی ShaftWizard منتقل کنید.");
     resolved=read(key,min,max,integer);
    }
    if(resolved===undefined){warnings.push("پارامتر مرکزی "+key+" انتخاب نشده است؛ محاسبه هیدرولیک کامل نیست.");invalidInputKeys.add("model."+key);return undefined;}
    if(!Number.isFinite(resolved)||resolved<min||resolved>max||(integer&&!Number.isInteger(resolved))){warnings.push("پارامتر مرکزی "+key+" خارج از محدوده معتبر است.");invalidInputKeys.add("model."+key);return undefined;}
    return resolved;
   };
   const rpm=hydraulicValue("motorRpm",p.hydraulicMotorRpm,1,10000);
   const cylinderCatalog=MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===p.hydraulicCylinderCatalogId);
   const catalogNumeric=(label:string)=>{const value=cylinderCatalog?.values.find(item=>item.label===label)?.value;return typeof value==="number"?value:undefined;};
   const catalogOuterDiameter=catalogNumeric("Cylinder outer diameter"),catalogRamDiameter=catalogNumeric("Ram diameter");
   const catalogMaxStaticPressureMPa=catalogNumeric("Maximum static pressure"),catalogDampingStrokeMm=catalogNumeric("Damping stroke");
   const construction=p.hydraulicCylinderConstruction??(cylinderCatalog?.id==="hydronic-mini-jack-80x5"?"plunger":undefined);
   const cylinderCount=hydraulicValue("hydraulicCylinderCount",p.hydraulicCylinderCount,1,8,true);
   const boreMm=hydraulicValue("hydraulicCylinderBoreMm",p.hydraulicCylinderBoreMm??catalogOuterDiameter,20,500);
   const rodMm=p.hydraulicRodDiameterMm??catalogRamDiameter??(inputs.hydraulicRodDiameterMm!==undefined?read("hydraulicRodDiameterMm",5,500):undefined);
   const effectiveDiameter=construction==="plunger"?rodMm:construction==="piston"?boreMm:undefined;
   const ropingRatio=hydraulicValue("hydraulicRopingRatio",p.hydraulicRopingRatio,1,2,true);
   const pumpEfficiency=hydraulicValue("hydraulicPumpEfficiency",p.hydraulicPumpEfficiency,.1,1);
   const maxPressureBar=hydraulicValue("hydraulicMaxPressureBar",p.hydraulicMaxPressureBar,10,500);
   if(!construction)warnings.push("ساختار پلانجری یا پیستونی سیلندر مشخص نشده؛ مساحت مؤثر برای محاسبه فشار انتخاب نمی‌شود.");
   if(cylinderCatalog&&p.hydraulicRodDiameterMm!==undefined&&catalogRamDiameter!==undefined&&Math.abs(p.hydraulicRodDiameterMm-catalogRamDiameter)>.1)warnings.push("قطر پلانجر ثبت‌شده با مقدار کاتالوگ جک انتخاب‌شده یکسان نیست.");
   if(cylinderCatalog&&p.hydraulicCylinderBoreMm!==undefined&&catalogOuterDiameter!==undefined&&Math.abs(p.hydraulicCylinderBoreMm-catalogOuterDiameter)>.1)warnings.push("قطر بدنه سیلندر ثبت‌شده با مقدار کاتالوگ جک انتخاب‌شده یکسان نیست.");
   const coreReady=[rpm,cylinderCount,effectiveDiameter,ropingRatio,pumpEfficiency,maxPressureBar].every(value=>value!==undefined);
   const railMetrics=evaluateSimpleBeamCheck("ریل راهنما",{span:"railSupportSpacingMm",load:"railDesignLateralLoadN",sectionModulus:"railSectionModulusMm3",secondMoment:"railSecondMomentMm4",elasticModulus:"railElasticModulusMPa",yieldStrength:"railYieldStrengthMPa",allowableDeflection:"railAllowableDeflectionMm"},read,warnings,assumptions);
   const hydraulicMetrics:EngineeringMetric[]=[];
   if(coreReady){
    const count=cylinderCount as number,bore=boreMm as number,ratio=ropingRatio as number,efficiency=pumpEfficiency as number,pressureLimit=maxPressureBar as number,rotationalSpeed=rpm as number;
    if(p.hydraulicJackType==="direct-acting"&&ratio!==1)warnings.push("آرایش جک مستقیم با نسبت تعلیق غیر از ۱:۱ سازگار نیست.");
    if(p.hydraulicJackType==="roped"&&ratio!==2)warnings.push("آرایش جک طنابی در این مدل با نسبت ۲:۱ تعریف شده است.");
    if(p.hydraulicJackType===undefined)warnings.push("نوع جک انتخاب نشده؛ تشخیص کورس و آرایش مکانیکی نهایی ممکن نیست.");
    if(p.hydraulicCylinderPlacement===undefined)warnings.push("محل نصب جک انتخاب نشده؛ هندسه سه‌بعدی جک ساخته نمی‌شود.");
    const areaM2=Math.PI*Math.pow((effectiveDiameter as number)/2000,2),movingMass=p.carMassKg+ratedLoad;
    const forcePerCylinderN=movingMass*g*ratio/count,pressurePa=forcePerCylinderN/Math.max(1e-9,areaM2),pressureBar=pressurePa/100000;
    const pistonSpeed=p.speedMs/ratio,flowM3s=areaM2*count*pistonSpeed,flowLMin=flowM3s*60000;
    const powerW=pressurePa*flowM3s/efficiency,omega=2*Math.PI*rotationalSpeed/60,motorTorque=powerW/omega;
    const pumpDisplacementCcRev=flowLMin*1000/rotationalSpeed,pressureMarginBar=pressureLimit-pressureBar;
    const theoreticalStrokeMm=p.travelMm/ratio;
    const strokeMm=p.hydraulicCylinderStrokeMm??(p.hydraulicJackType==="telescopic"?undefined:theoreticalStrokeMm);
    if(strokeMm!==undefined&&strokeMm+1e-6<theoreticalStrokeMm)warnings.push("کورس ثبت‌شده سیلندر از کورس نظری لازم برای نسبت تعلیق کمتر است؛ overtravel و هندسه مهار باید بررسی شود.");
    if(strokeMm===undefined)warnings.push("کورس واقعی سیلندر برای جک تلسکوپی ثبت نشده است؛ فقط کورس نظری بر اساس نسبت تعلیق قابل نمایش است.");
    if(pressureBar>pressureLimit)warnings.push("فشار محاسبه‌شده از حد فشار مرکزی مجموعه هیدرولیک بیشتر است؛ انتخاب سیلندر، پمپ، شیر و لوله باید بازنگری شود.");
    if(catalogMaxStaticPressureMPa!==undefined&&pressureBar>catalogMaxStaticPressureMPa*10)warnings.push("فشار کاری نظری از حداکثر فشار استاتیک اعلام‌شده در کاتالوگ جک بیشتر است؛ انتخاب جک و فشارهای گذرا باید با سازنده بازبینی شود.");
    if(p.carMassKg<=0)warnings.push("جرم خالی کابین برای محاسبه نیروی سیلندر باید با داده واقعی تکمیل شود.");
    const catalog=MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===p.hydraulicPowerUnitCatalogId);
    const catalogNumber=(label:string)=>{const value=catalog?.values.find(item=>item.label===label)?.value;return typeof value==="number"?value:undefined;};
    const catalogRangeMax=(item:typeof MANUFACTURER_REFERENCE_CATALOG[number]|undefined,label:string):number|undefined=>{
     const value=item?.values.find(entry=>entry.label===label)?.value;
     if(typeof value==="number")return value;
     if(typeof value!=="string")return undefined;
     const match=value.match(/([0-9]+(?:\.[0-9]+)?)\s*[–-]\s*([0-9]+(?:\.[0-9]+)?)/);
     if(match)return Number(match[2]);
     const upper=value.match(/(?:up to|تا)\s*([0-9]+(?:\.[0-9]+)?)/i);
     return upper?Number(upper[1]):undefined;
    };
    const catalogRangeMin=(item:typeof MANUFACTURER_REFERENCE_CATALOG[number]|undefined,label:string):number|undefined=>{
     const value=item?.values.find(entry=>entry.label===label)?.value;
     if(typeof value==="number")return value;
     if(typeof value!=="string")return undefined;
     const match=value.match(/([0-9]+(?:\.[0-9]+)?)\s*[–-]\s*([0-9]+(?:\.[0-9]+)?)/);
     return match?Number(match[1]):undefined;
    };
    const flowRangeLabel=catalog?.values.some(item=>item.label==="Flow range")?"Flow range":"Pump flow range";
    const powerRangeLabel=catalog?.values.some(item=>item.label==="Power range")?"Power range":"Motor power range";
    const catalogFlowMin=catalogRangeMin(catalog,flowRangeLabel),catalogFlow=catalogRangeMax(catalog,flowRangeLabel);
    const catalogPowerMin=catalogRangeMin(catalog,powerRangeLabel),catalogPower=catalogRangeMax(catalog,powerRangeLabel);
    const catalogTankRangeMin=catalogRangeMin(catalog,"Working oil tank capacity")??catalogRangeMin(catalog,"Working oil volume"),catalogTankRangeMax=catalogRangeMax(catalog,"Working oil tank capacity")??catalogRangeMax(catalog,"Working oil volume");
    const catalogOperatingPressure=catalogRangeMax(catalog,"Operating pressure");
    const tankVolume=catalogNumber("Maximum total oil capacity")??catalogNumber("Tank volume (2025 brochure)")??catalogNumber("Oil volume")??catalogNumber("Oil tank volume");
    if(!catalog)warnings.push("پاور یونیت سازنده انتخاب نشده؛ بازه دبی، توان و حجم مخزن برای مقایسه در دسترس نیست.");
    else if(catalog.geometryStatus==="reference-data-only")warnings.push("پاور یونیت فقط مرجع اطلاعاتی است؛ ابعاد و پیکربندی سفارش برای جانمایی CAD تأیید نشده‌اند.");
    else if(catalog.geometryStatus==="published-envelope-only")warnings.push("پاور یونیت فقط با پاکت بیرونی کاتالوگ مدل شده است؛ اجزای داخلی و مختصات پورت‌ها تأیید نشده‌اند.");
    if(catalogFlow!==undefined&&flowLMin>catalogFlow)warnings.push("دبی نظری موردنیاز از سقف بازه منتشرشده پاوریونیت مرجع بیشتر است؛ انتخاب PU60 یا هر مدل دیگر هنوز قطعی نیست.");
    if(catalogPower!==undefined&&powerW/1000>catalogPower)warnings.push("توان نظری موتور از سقف بازه توان منتشرشده پاوریونیت مرجع بیشتر است؛ پیکربندی موتور/پمپ باید تأیید شود.");
    if(catalogOperatingPressure!==undefined&&pressureBar>catalogOperatingPressure)warnings.push("فشار کاری نظری از بیشینه فشار کاری منتشرشده پاوریونیت مرجع بیشتر است.");
    if(catalogOperatingPressure!==undefined&&pressureLimit>catalogOperatingPressure)warnings.push("حد فشار مرکزی از بیشینه فشار کاری منتشرشده پاوریونیت مرجع بیشتر است.");
    const controlValve=MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===p.hydraulicValveCatalogId);
    const ruptureValve=MANUFACTURER_REFERENCE_CATALOG.find(item=>item.id===p.hydraulicRuptureValveCatalogId);
    if(!controlValve)warnings.push("شیر کنترل از کاتالوگ سازنده انتخاب نشده است؛ سازگاری فشار و دبی بررسی نشده است.");
    else if(controlValve.id==="blain-r10")warnings.push("Blain R10 شیر ترکیدگی است و جایگزین شیر کنترل سرعت/جهت نیست.");
    else{
     const maxFlow=catalogRangeMax(controlValve,"Flow range"),maxPressure=catalogRangeMax(controlValve,"Valve pressure range")??catalogRangeMax(controlValve,"Working pressure");
     if(maxFlow!==undefined&&flowLMin>maxFlow)warnings.push("دبی نظری از بیشینه دبی منتشرشده شیر کنترل انتخاب‌شده بیشتر است.");
     if(maxPressure!==undefined&&pressureLimit>maxPressure)warnings.push("حد فشار مرکزی از بیشینه فشار منتشرشده شیر کنترل انتخاب‌شده بیشتر است.");
    }
    if(!ruptureValve)warnings.push("شیر ترکیدگی/پاراشوت از کاتالوگ سازنده انتخاب نشده است.");
    else{
     const maxFlow=catalogRangeMax(ruptureValve,"Flow range"),maxPressure=catalogRangeMax(ruptureValve,"Working pressure");
     if(maxFlow!==undefined&&flowLMin>maxFlow)warnings.push("دبی نظری از بیشینه دبی منتشرشده شیر ترکیدگی انتخاب‌شده بیشتر است.");
     if(maxPressure!==undefined&&pressureLimit>maxPressure)warnings.push("حد فشار مرکزی از بیشینه فشار منتشرشده شیر ترکیدگی انتخاب‌شده بیشتر است.");
    }
    const rodRead=(key:string,min:number,max:number,integer=false)=>hydraulicValue(key,
      key==="hydraulicRodDiameterMm"?rodMm:
      key==="hydraulicCylinderUnsupportedLengthMm"?p.hydraulicCylinderUnsupportedLengthMm:
      key==="hydraulicCylinderEndConditionFactor"?p.hydraulicCylinderEndConditionFactor:
      key==="hydraulicCylinderElasticModulusMPa"?p.hydraulicCylinderElasticModulusMPa:p.hydraulicCylinderYieldStrengthMPa,min,max,integer);
    const bucklingReader:AnalysisInputReader=(key,min,max,integer=false)=>rodRead(key,min,max,integer)??0;
    const cylinderBucklingMetrics=evaluateHydraulicCylinderBuckling(forcePerCylinderN,bucklingReader,warnings,assumptions,cylinderCatalog);
    if(p.hydraulicPipeInnerDiameterMm&&p.hydraulicPipeInnerDiameterMm>0){
     const pipeArea=Math.PI*Math.pow(p.hydraulicPipeInnerDiameterMm/2000,2),flowVelocity=flowM3s/pipeArea;
     hydraulicMetrics.push(metric("سرعت جریان نظری در لوله",flowVelocity,"m/s",2,"بدون معیار پذیرش؛ افت فشار و الزامات سازنده باید جداگانه بررسی شوند."));
    } else warnings.push("قطر داخلی لوله هیدرولیک انتخاب نشده؛ سرعت جریان و افت فشار خط قابل ارزیابی نیست.");
    assumptions.push("نیروی جک، فشار و دبی از جرم کابین و بار نامی، تعداد سیلندر، قطر داخلی، نسبت تعلیق و سرعت مدل مرکزی محاسبه شده‌اند؛ اصطکاک آب‌بند، افت شیر و لوله، دمای روغن، سیکل کاری و رفتار اضطراری لحاظ نشده‌اند.");
    assumptions.push("در آرایش غیرمستقیم ۲:۱ با قرقره متحرک روی جک، کورس و سرعت پیستون نصف حرکت و سرعت کابین و نیروی منتقل‌شده به جک دو برابر بار معادل هر سیلندر فرض شده‌اند؛ مسیر واقعی طناب، نقاط مهار و نسبت مکانیکی باید با نقشه سازنده تأیید شود.");
    assumptions.push("مشخصات پاوریونیت از رکورد کاتالوگ سازنده خوانده می‌شود و فقط برای مقایسه مقدماتی است؛ تطبیق پمپ، موتور، مخزن، شیر، خنک‌کاری و duty cycle لازم است.");
    hydraulicMetrics.push(
     metric("بار نامی",ratedLoad,"kg",1),metric("جرم متحرک کل کابین و بار",movingMass,"kg",1),metric("تعداد سیلندر",count,"عدد",0),
     metric("نیروی هر سیلندر",forcePerCylinderN/1000,"kN",2),metric("قطر بدنه / بُر سیلندر",bore,"mm",1),metric("قطر مؤثر محاسباتی",effectiveDiameter as number,"mm",1,construction==="plunger"?"قطر پلانجر از کاتالوگ/مدل مرکزی":"قطر داخلی پیستون از مدل مرکزی"),
     metric("مساحت مؤثر هر سیلندر",areaM2*1e6,"mm²",0),metric("فشار کاری نظری",pressureBar,"bar",2),
     metric("حاشیه تا فشار حدی مرکزی",pressureMarginBar,"bar",2),metric("دبی موردنیاز پمپ",flowLMin,"L/min",1),
      ...(catalogMaxStaticPressureMPa===undefined?[]:[metric("حداکثر فشار استاتیک اعلام‌شده جک",catalogMaxStaticPressureMPa*10,"bar",1,"تبدیل مقدار کاتالوگ MPa به bar؛ این مقدار جایگزین فشار کاری مجاز مجموعه یا تنظیم شیر اطمینان نیست.")]),
      ...(catalogDampingStrokeMm===undefined?[]:[metric("کورس میرایی اعلام‌شده جک",catalogDampingStrokeMm,"mm",0)]),
     metric("توان هیدرولیکی ورودی موتور",powerW/1000,"kW",2),metric("گشتاور موتور پمپ در RPM مرکزی",motorTorque,"N·m",1),
     metric("جابجایی حجمی نظری پمپ",pumpDisplacementCcRev,"cc/rev",1),
     metric("کورس سیلندر",strokeMm??theoreticalStrokeMm,"mm",0,strokeMm===undefined?"کورس نظری بر اساس travel / roping ratio؛ کورس واقعی ثبت نشده":"از مدل مرکزی"),
     ...(catalogFlowMin===undefined?[]:[metric("حد پایین بازه دبی پاوریونیت مرجع",catalogFlowMin,"L/min",1)]),
     ...(catalogFlow===undefined?[]:[metric("حد بالای بازه دبی پاوریونیت مرجع",catalogFlow,"L/min",1)]),
     ...(catalogPowerMin===undefined?[]:[metric("حد پایین بازه توان پاوریونیت مرجع",catalogPowerMin,"kW",2)]),
     ...(catalogPower===undefined?[]:[metric("حد بالای بازه توان پاوریونیت مرجع",catalogPower,"kW",2)]),
     ...(tankVolume===undefined?[]:[metric("حجم مخزن پاوریونیت کاتالوگ",tankVolume,"L",0)]),
     ...(catalogTankRangeMin===undefined?[]:[metric("حد پایین بازه حجم روغن مخزن پاوریونیت مرجع",catalogTankRangeMin,"L",0)]),
     ...(catalogTankRangeMax===undefined?[]:[metric("حد بالای بازه حجم روغن مخزن پاوریونیت مرجع",catalogTankRangeMax,"L",0)]),
     ...(catalogOperatingPressure===undefined?[]:[metric("بیشینه فشار کاری پاوریونیت مرجع",catalogOperatingPressure,"bar",1)]),
     ...hydraulicMetrics,...railMetrics,...cylinderBucklingMetrics
    );
   } else {
    warnings.push("محاسبات اصلی هیدرولیک تا ثبت تعداد سیلندر، قطر داخلی، نسبت تعلیق، بازده پمپ، حد فشار و سرعت موتور در مدل مرکزی ناقص می‌ماند.");
    hydraulicMetrics.push(metric("بار نامی",ratedLoad,"kg",1));
   }
   assumptions.push("این خروجی برآورد مقدماتی فشار، دبی و توان است؛ محاسبه کامل شیر ترکیدگی، پاراشوت، جک تلسکوپی، پایداری ستون، کمانش، نشتی و الزامات استاندارد نیست.");
   return finalize(project,hydraulicMetrics,warnings,assumptions,evidenceValuesForElevator(project,p,inputs,true),invalidInputKeys);
  }
  const centralValue=(key:string,value:number|undefined,min:number,max:number,integer=false):number|undefined=>{
   if(value===undefined){warnings.push("پارامتر مرکزی "+key+" انتخاب نشده است؛ محاسبه کشش و بار طناب تا ثبت داده معتبر کامل نمی‌شود.");invalidInputKeys.add("model."+key);return undefined;}
   if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value))){warnings.push("پارامتر مرکزی "+key+" خارج از محدوده معتبر است.");invalidInputKeys.add("model."+key);return undefined;}
   return value;
  };
  const ropeCount=centralValue("tractionRopeCount",p.tractionRopeCount,1,24,true);
  const ropeDiameter=centralValue("tractionRopeDiameterMm",p.tractionRopeDiameterMm,1,100);
  const grooveCount=centralValue("tractionSheaveGrooveCount",p.tractionSheaveGrooveCount,1,24,true);
  const ropeLinear=centralValue("tractionRopeLinearMassKgPerM",p.tractionRopeLinearMassKgPerM,0.001,50);
  const mbl=centralValue("tractionRopeMinimumBreakingLoadKN",p.tractionRopeMinimumBreakingLoadKN,.1,500);
  const sheave=centralValue("tractionSheaveDiameterMm",p.tractionSheaveDiameterMm,50,3000);
  const mu=p.tractionGrooveFrictionCoefficient===undefined?undefined:centralValue("tractionGrooveFrictionCoefficient",p.tractionGrooveFrictionCoefficient,0,1.5);
  const wrapDeg=p.tractionWrapAngleDeg===undefined?undefined:centralValue("tractionWrapAngleDeg",p.tractionWrapAngleDeg,1,360);
  const suspensionRatio=centralValue("tractionSuspensionRatio",p.tractionSuspensionRatio,1,2,true);
  const ropeDynamicFactor=centralValue("tractionRopeDynamicFactor",p.tractionRopeDynamicFactor,1,5);
  const ropeTerminationEfficiency=centralValue("tractionRopeTerminationEfficiency",p.tractionRopeTerminationEfficiency,.1,1);
  const rpm=centralValue("tractionMachineRatedRpm",p.tractionMachineRatedRpm,1,10000);
  const acceleration=acc;
  const ropeInputsReady=[ropeCount,ropeDiameter,grooveCount,ropeLinear,mbl,sheave,suspensionRatio,ropeDynamicFactor,ropeTerminationEfficiency].every(value=>value!==undefined)&&acceleration<9.80665;
  const counterweight=p.carMassKg+ratedLoad*p.balanceFactor;
  const residual=Math.max(ratedLoad*(1-p.balanceFactor),ratedLoad*p.balanceFactor);
  const centralTractionModel=ropeInputsReady?calculateTractionDriveModel({
   ratedLoadKg:ratedLoad,carMassKg:p.carMassKg,balanceFactor:p.balanceFactor,travelMm:p.travelMm,carSpeedMs:p.speedMs,
   driveEfficiency:efficiency,suspensionRatio:suspensionRatio as 1|2,ropeCount:ropeCount as number,
   ropeDiameterMm:ropeDiameter as number,sheaveGrooveCount:grooveCount as number,
   ropeLinearMassKgPerM:ropeLinear as number,ropeMinimumBreakingLoadKN:mbl as number,
   ropeDynamicFactor:ropeDynamicFactor as number,ropeTerminationEfficiency:ropeTerminationEfficiency as number,
   sheaveDiameterMm:sheave as number,grooveFrictionCoefficient:mu,wrapAngleDeg:wrapDeg,accelerationMs2:acceleration,
  }):null;
  const powerW=centralTractionModel?centralTractionModel.estimatedDriveInputPowerKw*1000:residual*g*p.speedMs/efficiency;
  const omega=rpm===undefined?undefined:2*Math.PI*rpm/60;
  const motorTorque=omega?powerW/omega:undefined;
  const ropeMetrics:EngineeringMetric[]=[];
  if(centralTractionModel){
   const model=centralTractionModel;
   const safety=model.screeningStrengthRatio;
   if(safety<1)warnings.push("شاخص MBL تعدیل‌شده کمتر از ۱ است؛ انتخاب طناب و آرایش باید فوراً بازبینی شود. این شاخص معیار پذیرش استاندارد نیست.");
   if(p.tractionMachineRatedPowerKw!==undefined&&model.estimatedDriveInputPowerKw>p.tractionMachineRatedPowerKw)warnings.push("توان محرکهٔ برآوردی شامل شتاب از توان نامی ثبت‌شده ماشین بیشتر است.");
   if(p.tractionMachineRatedTorqueNm!==undefined&&motorTorque!==undefined&&motorTorque>p.tractionMachineRatedTorqueNm)warnings.push("گشتاور موتور برآوردی از گشتاور نامی ثبت‌شده ماشین بیشتر است؛ نسبت انتقال و راندمان واقعی باید بررسی شوند.");
   ropeMetrics.push(
    metric("جرم طناب تخمینی",model.estimatedTotalRopeMassKg,"kg",1),
    metric("طول تخمینی هر طناب",model.estimatedRopeLengthPerRopeM,"m",2),
    metric("نسبت تعلیق",suspensionRatio as number,"—",0),
    metric("بار استاتیک بیشینه هر طناب",model.maximumStaticTensionPerRopeKN,"kN",3),
    metric("افزایش بار هر طناب ناشی از شتاب",model.accelerationIncrementPerRopeKN,"kN",3),
    metric("بار پس از اثر شتاب",model.accelerationAdjustedTensionPerRopeKN,"kN",3),
    metric("بار طراحی هر طناب پس از ضریب افزوده",model.designTensionPerRopeKN,"kN",3),
    metric("نسبت MBL تعدیل‌شده به بار طراحی",model.screeningStrengthRatio,"—",2,"شاخص غربالگری؛ بدون حکم قبولی استاندارد."),
    metric("نسبت قطر فلکه به قطر طناب D/d",model.sheaveToRopeDiameterRatio,"—",1,"مقایسه هندسی مقدماتی؛ حد مجاز باید از سازنده طناب/ماشین و استاندارد مربوط تأیید شود."),
    ...(model.capstanCapacityRatio===null?[]:[metric("ظرفیت اصطکاک Capstan غربالگری",model.capstanCapacityRatio,"—",2)]),
    ...(model.capstanScreeningReserve===null?[]:[metric("حاشیه Capstan غربالگری",model.capstanScreeningReserve,"—",2)]),
    metric("گشتاور پایدار فلکه",model.steadySheaveTorqueNm,"N·m",1),
    metric("گشتاور قله فلکه با شتاب",model.peakSheaveTorqueNm,"N·m",1),
    metric("سرعت دورانی فلکه",model.requiredSheaveSpeedRpm,"rpm",1),
    metric("توان مکانیکی پایدار فلکه",model.steadySheaveMechanicalPowerKw,"kW",2),
    metric("توان مکانیکی قله فلکه",model.peakSheaveMechanicalPowerKw,"kW",2),
    metric("توان ورودی محرکه تخمینی",model.estimatedDriveInputPowerKw,"kW",2),
   );
   assumptions.push(...model.limitations);
  } else {
   warnings.push("محاسبه مرکزی کشش کامل نیست؛ قطر طناب، تعداد شیار، تعداد طناب، جرم خطی، MBL، نسبت تعلیق، ضریب دینامیکی، بازده سرطناب و قطر فلکه باید تکمیل شوند.");
  }
  if(p.tractionMachineRatedPowerKw===undefined)warnings.push("توان نامی موتور در مدل مرکزی ثبت نشده؛ امکان مقایسه توان موردنیاز با ظرفیت موتور وجود ندارد.");
  if(p.tractionMachineRatedTorqueNm===undefined)warnings.push("گشتاور نامی موتور در مدل مرکزی ثبت نشده؛ امکان کنترل ظرفیت گشتاور موتور وجود ندارد.");
  if(p.tractionMachineRatedRpm===undefined)warnings.push("سرعت نامی موتور در مدل مرکزی ثبت نشده؛ گشتاور موتور قابل محاسبه نیست.");
  const railMetrics=evaluateSimpleBeamCheck("ریل راهنما",{span:"railSupportSpacingMm",load:"railDesignLateralLoadN",sectionModulus:"railSectionModulusMm3",secondMoment:"railSecondMomentMm4",elasticModulus:"railElasticModulusMPa",yieldStrength:"railYieldStrengthMPa",allowableDeflection:"railAllowableDeflectionMm"},read,warnings,assumptions);
  warnings.push("ضریب MBL به‌تنهایی معیار پذیرش استاندارد نیست؛ ضریب دینامیکی، نوع طناب، سرطناب، خمشی فلکه و نسخه استاندارد باید جداگانه بررسی شوند.");
  assumptions.push("بار نامی در سیستم‌های نفرمحور از تعداد نفرات × ۷۵ کیلوگرم و در سیستم‌های باربری از ظرفیت kg مستند محاسبه می‌شود.");
  assumptions.push("جرم طناب با طول حرکت × تعداد طناب × نسبت تعلیق تخمین زده شده؛ طول واقعی، طناب‌های جبران، جرم سرطناب و اتصالات لحاظ نشده‌اند.");
  assumptions.push("توان از بدترین عدم‌تعادل بین کابین پر و کابین خالی برآورد شده است؛ سرعت نامی از مدل مرکزی و بازده محرکه از پارامتر مرکزی استفاده می‌شود. اینرسی، اصطکاک، تلفات گیربکس، duty و ضریب سرویس کامل مدل نشده‌اند.");
  assumptions.push("نسبت MBL با ضریب دینامیکی و بازده سرطناب ثبت‌شده در مدل مرکزی تعدیل شده، اما همچنان جایگزین محاسبه طناب بر اساس آرایش تعلیق، خمش فلکه، terminations، خستگی و نسخه استاندارد نیست.");
  assumptions.push("رابطه capstan غربالگری ساده است و هندسه شیار، زاویه شیار، خمش طناب، شرایط سطح و الزامات استاندارد در آن نیست.");
  assumptions.push("تحلیل ترافیک از تقریب توزیع یکنواخت مقصدها و سفر رفت‌وبرگشت در حالت up-peak استفاده می‌کند.");
  const metrics=[
   metric("بار نامی",ratedLoad,"kg",1,resolveLiftRatedLoad(p).basis),
   metric("جرم وزنه تعادل تخمینی",counterweight,"kg",1),
   metric("عدم‌تعادل بدترین حالت",residual,"kg",1),
   metric("توان حالت پایدار بدترین حالت",powerW/1000,"kW",2),
   ...(motorTorque===undefined?[]:[metric("گشتاور موتور در RPM نامی مرکزی",motorTorque,"N·m",1)]),
   ...ropeMetrics,...railMetrics,
   metric("مسافت شتاب‌گیری تا سرعت نامی",accelDistance,"m",2),metric("مسافت توقف با کاهش سرعت ورودی",stopDistance,"m",2),...trafficMetrics
  ];
  return finalize(project,metrics,warnings,assumptions,evidenceValuesForElevator(project,p,inputs,false),invalidInputKeys);
 }
 const p=resolveProjectParameterValues(project) as EscalatorInput;
 const baseValidation=calculateEscalator(p);
 for(const warning of baseValidation.warnings||[])warnings.push(warning);
 const angle=Math.max(1,Math.min(45,p.inclinationDeg))*Math.PI/180,rise=p.riseMm/1000;
 const length=rise/Math.sin(angle),horizontal=rise/Math.tan(angle),pitch=Math.max(.01,p.stepPitchMm/1000);
 const stepCount=Math.ceil(length/pitch),personsPerStep=p.stepWidthMm>=1000?2:p.stepWidthMm>=800?1.5:1;
 const occupancy=read("stepOccupancyFactor",0,1),theoreticalCapacity=p.speedMs/pitch*3600*personsPerStep,practicalCapacity=theoreticalCapacity*occupancy;
 const movingMass=read("movingMassKg",1,1000000),eff=read("driveEfficiency",.1,1);
 const rpm=read("motorRpm",1,10000),decel=read("decelerationMs2",.01,10);
 const power=movingMass*g*Math.sin(angle)*p.speedMs/eff,torque=power/(2*Math.PI*rpm/60),stopDistance=p.speedMs*p.speedMs/(2*decel);
 const trussMetrics=evaluateSimpleBeamCheck("خرپای پله‌برقی",{span:"trussSupportSpanMm",load:"trussDesignLoadN",sectionModulus:"trussSectionModulusMm3",secondMoment:"trussSecondMomentMm4",elasticModulus:"trussElasticModulusMPa",yieldStrength:"trussYieldStrengthMPa",allowableDeflection:"trussAllowableDeflectionMm"},read,warnings,assumptions);
 const handrailSpeed=read("handrailSpeedMs",0,2);
 if(Math.abs(handrailSpeed-p.speedMs)>.02)warnings.push("سرعت ورودی هندریل با سرعت پله اختلاف دارد؛ نسبت سرعت و الزامات سازنده باید بررسی شود.");
 assumptions.push("جرم متحرک کل یک ورودی تخمینی کاربر است و باید وزن واقعی پله‌ها، زنجیر، هندریل و بار مسافر را از داده سازنده دریافت کند.");
 assumptions.push("توان فقط مؤلفه گرانشی حرکت در شیب را با بازده ورودی در نظر می‌گیرد؛ اصطکاک، برگشت زنجیر، رولرها، بارگیری و ضریب سرویس حذف شده‌اند.");
 assumptions.push("ظرفیت عبور از تعداد نفر فرضی در هر گام و ضریب اشغال کاربر تخمین زده شده است.");
 const metrics=[
  metric("طول هندسی شیب",length,"m",3),metric("پیشروی افقی",horizontal,"m",3),metric("تعداد گام روی شیب",stepCount,"steps",0),
  metric("نیروی گرانشی در امتداد شیب",movingMass*g*Math.sin(angle),"N",0),metric("توان محرکه تخمینی",power/1000,"kW",2),
  metric("گشتاور موتور در RPM ورودی",torque,"N·m",1),metric("مسافت توقف نظری",stopDistance,"m",2),
  metric("اختلاف سرعت هندریل و پله",handrailSpeed-p.speedMs,"m/s",3),metric("ظرفیت نظری عبور نفرات",theoreticalCapacity,"persons/h",0),metric("ظرفیت عبور با ضریب اشغال",practicalCapacity,"persons/h",0),metric("تعداد نفر نظری در دقیقه",p.speedMs/pitch*personsPerStep,"persons/min",1),...trussMetrics
 ];
 return finalize(project,metrics,warnings,assumptions,evidenceValuesForEscalator(project,p,inputs),invalidInputKeys);
}


function reportHtml(value:unknown):string {
 return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}

export function exportEngineeringAnalysisHtml(project:EngineeringProjectModel,analysis:EngineeringAnalysis):string {
 const equipment=project.equipmentType==="elevator"?"آسانسور":"پله‌برقی";
 const metrics=analysis.metrics.map(item=>"<tr><td>"+reportHtml(item.label)+"</td><td>"+reportHtml(item.value.toLocaleString("en-US",{maximumFractionDigits:item.precision??2}))+"</td><td>"+reportHtml(item.unit)+"</td><td>"+reportHtml(item.note||"")+"</td></tr>").join("");
 const warnings=analysis.warnings.map(item=>"<li>"+reportHtml(item)+"</li>").join("");
 const assumptions=analysis.assumptions.map(item=>"<li>"+reportHtml(item)+"</li>").join("");
 const evidence=analysis.evidenceSummary;
 const inputs=Object.entries(project.analysisInputs||{}).map(([key,value])=>"<tr><td>"+reportHtml(key)+"</td><td>"+reportHtml(value)+"</td><td>"+reportHtml(project.analysisInputEvidence?.[key]?.status||"unverified")+"</td></tr>").join("");
 return "<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>"+reportHtml(project.name)+" · گزارش محاسبات مهندسی</title><style>body{font-family:Arial,sans-serif;direction:rtl;margin:28px;color:#172033;line-height:1.7}h1,h2{color:#12334d}table{width:100%;border-collapse:collapse;margin:12px 0 24px}th,td{border:1px solid #aab4bf;padding:7px;text-align:right;font-size:12px}th{background:#edf2f7}.warning{color:#8a3c00}.meta{background:#f4f6f8;padding:12px;margin:12px 0}@media print{body{margin:12mm}button{display:none}}</style></head><body><h1>گزارش محاسبات مهندسی · IlianaLift</h1><div class=\"meta\"><b>پروژه:</b> "+reportHtml(project.name)+"<br><b>تجهیز:</b> "+equipment+"<br><b>نسخه مدل مرکزی:</b> "+analysis.sourceRevision+"<br><b>تاریخ تولید:</b> "+new Date().toISOString()+"<br><b>مدارک ورودی:</b> "+evidence.verified+" تأیید معتبر از "+evidence.total+" · "+evidence.unverified+" بدون تأیید · "+evidence.stale+" منسوخ · "+evidence.rejected+" ردشده</div><h2>نتایج محاسبات</h2><table><thead><tr><th>شاخص</th><th>مقدار</th><th>واحد</th><th>یادداشت</th></tr></thead><tbody>"+metrics+"</tbody></table><h2>ورودی‌های تحلیل و وضعیت مدرک</h2><table><thead><tr><th>کلید ورودی</th><th>مقدار</th><th>وضعیت مدرک</th></tr></thead><tbody>"+inputs+"</tbody></table><h2 class=\"warning\">هشدارها</h2><ul>"+warnings+"</ul><h2>فرض‌ها و محدودیت‌ها</h2><ul>"+assumptions+"</ul><hr><p><b>محدودیت استفاده:</b> این گزارش شامل محاسبات مقدماتی و غربالگری بر اساس ورودی‌های ثبت‌شده است؛ گواهی طراحی، تأییدیه انطباق استاندارد یا جایگزین بازبینی مهندس واجد صلاحیت نیست. ورودی‌های فاقد سند معتبر یا بازبینی‌شده نباید به‌عنوان داده قطعی سازنده تلقی شوند.</p><button onclick=\"window.print()\">چاپ / ذخیره PDF</button></body></html>";
}
