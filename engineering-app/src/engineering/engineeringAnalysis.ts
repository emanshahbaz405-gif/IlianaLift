import { getProjectParameterIssues, resolveProjectParameterValues, type EngineeringProjectModel } from "./engineeringProjectModel";
import type { LiftDesignInput } from "./liftDesignEngine";
import type { EscalatorInput } from "./escalatorDesignEngine";

export type EngineeringMetric={label:string;value:number;unit:string;precision?:number;note?:string};
export type EngineeringAnalysis={sourceRevision:number;metrics:EngineeringMetric[];warnings:string[];assumptions:string[]};
const g=9.80665;
const metric=(label:string,value:number,unit:string,precision=2,note?:string):EngineeringMetric=>({label,value:Number.isFinite(value)?value:0,unit,precision,note});

export function calculateAdvancedEngineering(project:EngineeringProjectModel):EngineeringAnalysis{
 const inputs=project.analysisInputs||{},warnings:string[]=[],assumptions:string[]=[];
 const parameterIssues=getProjectParameterIssues(project);
 for(const issue of parameterIssues)warnings.push("پارامتر "+issue.parameter+" اعمال نشد: "+issue.message);
 assumptions.push("خروجی این تحلیل از نسخه "+project.revision+" مدل مرکزی و پارامترهای حل‌شده همان نسخه مشتق شده است.");
 if(project.equipmentType==="elevator"){
  const p=resolveProjectParameterValues(project) as LiftDesignInput;
  const ropeCount=Math.max(1,inputs.ropeCount||6),ropeLinear= Math.max(0,inputs.ropeLinearMassKgPerM||.5),mbl=Math.max(0,inputs.ropeMinBreakingLoadKN||40);
  const sheave=Math.max(1,inputs.sheaveDiameterMm||400),rpm=Math.max(1,inputs.motorRpm||1500),acc=Math.max(.01,inputs.accelerationMs2||.8),decel=Math.max(.01,inputs.decelerationMs2||1);
  const population=Math.max(1,inputs.populationServed||300),peakDemand=Math.max(0,Math.min(1,inputs.peakDemandPercent??.12)),loadFactor=Math.max(.1,Math.min(1,inputs.carLoadFactor??.8)),doorCycle=Math.max(0,inputs.doorCycleSeconds??8),transfer=Math.max(0,inputs.passengerTransferSeconds??1.2),stopTime=Math.max(0,inputs.floorStopTimeSeconds??2),liftCount=Math.max(1,Math.floor(inputs.numberOfLifts||1));
  const mu=Math.max(0,inputs.frictionCoefficient||.1),wrap=Math.max(1,inputs.wrapAngleDeg||180)*Math.PI/180;
  const load=p.ratedPersons*75,travel=p.travelMm/1000,ropeMass=ropeLinear*travel*ropeCount;
  const counterweight=p.carMassKg+load*p.balanceFactor,residual=load*(1-p.balanceFactor);
  const efficiency=Math.max(.01,Math.min(1,p.efficiency));
  const powerW=residual*g*p.speedMs/efficiency,omega=2*Math.PI*rpm/60;
  const staticRopeLoad=(p.carMassKg+load+ropeMass)*g/ropeCount/1000;
  const safety=mbl>0?mbl/staticRopeLoad:0;
  const tensionRatio=(p.carMassKg+load+ropeMass)/Math.max(1,counterweight+ropeMass);
  const tractionCapacity=Math.exp(mu*wrap);
  const tractionReserve=tractionCapacity/Math.max(.001,tensionRatio);
  const stopDistance=p.speedMs*p.speedMs/(2*decel),accelDistance=p.speedMs*p.speedMs/(2*acc);
  const passengersPerTrip=Math.max(1,p.ratedPersons*loadFactor),expectedStops=Math.max(0,p.floors*(1-Math.pow(1-1/Math.max(1,p.floors),passengersPerTrip)));
  const averageReversalHeight=(p.travelMm/1000)*passengersPerTrip/(passengersPerTrip+1);
  const cruiseDistance=Math.max(0,2*averageReversalHeight-accelDistance-stopDistance);
  const travelRoundTrip=2*(accelDistance+stopDistance)+cruiseDistance/Math.max(.01,p.speedMs);
  const roundTrip=travelRoundTrip+expectedStops*(stopTime+transfer)+doorCycle*2;
  const interval=roundTrip/liftCount,handlingPerFiveMinutes=300*passengersPerTrip/Math.max(1,roundTrip),handlingPercent=handlingPerFiveMinutes/population*100,peakRequired=population*peakDemand;
  const motorTorque=powerW/omega,sheaveTorque=residual*g*sheave/2000/efficiency;
  if(safety<8)warnings.push("ضریب ایمنی طناب بر اساس فرض‌های ورودی کمتر از ۸ شده است؛ این عدد معیار پذیرش استاندارد نیست و باید با ضوابط، گواهی طناب و آرایش واقعی بررسی شود.");
  if(tractionReserve<1)warnings.push("نسبت کشش ساده‌شده از ظرفیت مدل اصطکاکی ورودی بیشتر است؛ آرایش شیار، زاویه تماس، تعداد طناب و بارگذاری واقعی باید بازبینی شود.");
  if(p.drive==="hydraulic")warnings.push("مدل طناب/فلکه و نسبت کشش برای محرکه کششی تدوین شده و برای آسانسور هیدرولیک کاربرد مستقیم ندارد.");
  assumptions.push("بار نامی با فرض مقدماتی ۷۵ kg به‌ازای هر نفر محاسبه شده است.");
  assumptions.push("جرم طناب بر اساس طول حرکت و تعداد طناب تخمین زده شده؛ طول واقعی، نسبت تعلیق، طناب‌های جبران و وزن اتصالات وارد نشده‌اند.");
  assumptions.push("رابطه capstan فقط غربالگری ساده اصطکاک است؛ هندسه شیار، زاویه شیار، خمش طناب، شرایط سطح و الزامات استاندارد در آن نیست.");
  assumptions.push("توان و گشتاور، برآورد اولیه حالت پایدارند؛ اینرسی دورانی، شتاب، تلفات گیربکس، duty و ضریب سرویس کامل مدل نشده‌اند.");
  assumptions.push("تحلیل ترافیک از تقریب توزیع یکنواخت مقصدها و سفر رفت‌وبرگشت در حالت up-peak استفاده می‌کند؛ الگوی ورود/خروج، کنترل گروهی، طبقات ویژه، زمان‌بندی واقعی درب و شبیه‌سازی رویدادگسسته لحاظ نشده است.");
  if(handlingPercent<peakDemand*100)warnings.push("ظرفیت جابه‌جایی پنج‌دقیقه‌ای ساده‌شده از تقاضای اوج ورودی کمتر است؛ تعداد آسانسورها، ظرفیت کابین، سرعت یا الگوی ترافیک باید بازنگری شود.");
  return {sourceRevision:project.revision,metrics:[
   metric("بار نامی تخمینی",load,"kg",1),metric("جرم وزنه تعادل تخمینی",counterweight,"kg",1),metric("جرم طناب تخمینی",ropeMass,"kg",1),
   metric("توان حالت پایدار",powerW/1000,"kW",2),metric("گشتاور موتور در RPM ورودی",motorTorque,"N·m",1),metric("گشتاور فلکه تخمینی",sheaveTorque,"N·m",1),
   metric("بار استاتیک هر طناب",staticRopeLoad,"kN",3),metric("نسبت MBL به بار استاتیک طناب",safety,"—",2),
   metric("ظرفیت اصطکاک ساده‌شده",tractionCapacity,"—",2),metric("حاشیه نسبت کشش ساده‌شده",tractionReserve,"—",2),
   metric("مسافت شتاب‌گیری تا سرعت نامی",accelDistance,"m",2),metric("مسافت توقف با کاهش سرعت ورودی",stopDistance,"m",2),metric("تعداد توقف مورد انتظار در سفر",expectedStops,"stops",1),metric("زمان سفر رفت‌وبرگشت تخمینی",roundTrip,"s",1),metric("فاصله زمانی اعزام گروه",interval,"s",1),metric("ظرفیت جابه‌جایی پنج‌دقیقه‌ای",handlingPerFiveMinutes*12,"persons/h",0),metric("ظرفیت پنج‌دقیقه‌ای نسبت به جمعیت",handlingPercent,"% of population",1),metric("تقاضای اوج پنج‌دقیقه‌ای",peakRequired,"persons",0)
  ],warnings,assumptions};
 }
 const p=resolveProjectParameterValues(project) as EscalatorInput;
 const angle=Math.max(1,Math.min(45,p.inclinationDeg))*Math.PI/180,rise=p.riseMm/1000;
 const length=rise/Math.sin(angle),horizontal=rise/Math.tan(angle),pitch=Math.max(.01,p.stepPitchMm/1000);
 const stepCount=Math.ceil(length/pitch),personsPerStep=p.stepWidthMm>=1000?2:p.stepWidthMm>=800?1.5:1,occupancy=Math.max(0,Math.min(1,inputs.stepOccupancyFactor??.65)),theoreticalCapacity=p.speedMs/pitch*3600*personsPerStep,practicalCapacity=theoreticalCapacity*occupancy,movingMass=Math.max(0,inputs.movingMassKg||2500),eff=Math.max(.01,Math.min(1,inputs.driveEfficiency||.85));
 const rpm=Math.max(1,inputs.motorRpm||1500),decel=Math.max(.01,inputs.decelerationMs2||.8);
 const power=movingMass*g*Math.sin(angle)*p.speedMs/eff,torque=power/(2*Math.PI*rpm/60);
 const stopDistance=p.speedMs*p.speedMs/(2*decel),handrailSpeed=inputs.handrailSpeedMs??p.speedMs;
 if(occupancy<=0||occupancy>1)warnings.push("ضریب اشغال باید بین صفر و یک باشد.");
 if(Math.abs(handrailSpeed-p.speedMs)>.02)warnings.push("سرعت ورودی هندریل با سرعت پله اختلاف دارد؛ نسبت سرعت و الزامات سازنده باید بررسی شود.");
 assumptions.push("جرم متحرک کل، یک ورودی تخمینی کاربر است و شامل وزن واقعی پله‌ها، زنجیر، هندریل و بار مسافر باید از داده سازنده تکمیل شود.");
 assumptions.push("توان فقط مؤلفه گرانشی حرکت در شیب را با بازده ورودی در نظر می‌گیرد؛ اصطکاک، برگشت زنجیر، رولرها، بارگیری و ضریب سرویس حذف شده‌اند.");
 assumptions.push("تعداد پله روی شیب از طول هندسی تقسیم بر گام محاسبه شده و پاگردهای افقی/انتقال در آن لحاظ نشده‌اند.");
 assumptions.push("ظرفیت عبور پله‌برقی از تعداد نفر فرضی در هر گام و ضریب اشغال کاربر تخمین زده شده؛ فاصله‌گیری واقعی، بار دستی، چمدان، سرعت سوارشدن، توقف و الزامات دسترسی در آن لحاظ نشده‌اند.");
 return {sourceRevision:project.revision,metrics:[
  metric("طول هندسی شیب",length,"m",3),metric("پیشروی افقی",horizontal,"m",3),metric("تعداد گام روی شیب",stepCount,"steps",0),
  metric("نیروی گرانشی در امتداد شیب",movingMass*g*Math.sin(angle),"N",0),metric("توان محرکه تخمینی",power/1000,"kW",2),
  metric("گشتاور موتور در RPM ورودی",torque,"N·m",1),metric("مسافت توقف نظری",stopDistance,"m",2),
  metric("اختلاف سرعت هندریل و پله",handrailSpeed-p.speedMs,"m/s",3),metric("ظرفیت نظری عبور نفرات",theoreticalCapacity,"persons/h",0),metric("ظرفیت عبور با ضریب اشغال",practicalCapacity,"persons/h",0),metric("تعداد نفر نظری در دقیقه",p.speedMs/pitch*personsPerStep,"persons/min",1)
 ],warnings,assumptions};
}
