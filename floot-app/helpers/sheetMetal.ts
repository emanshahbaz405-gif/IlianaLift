export type SheetMetalBend={id:string;angleDeg:number;insideRadiusMm:number;thicknessMm:number;kFactor:number};
export type SheetMetalPanel={widthMm:number;heightMm:number;thicknessMm:number;material:string;bends:SheetMetalBend[]};
export type SheetMetalCalculation={bendAllowanceMm:number;bendDeductionMm:number;setbackMm:number;flatLengthMm:number;valid:boolean;warnings:string[]};
export function calculateSheetMetalBend(bend:SheetMetalBend):SheetMetalCalculation{
 const warnings:string[]=[];const angle=Math.abs(bend.angleDeg)*Math.PI/180,r=Math.max(0,bend.insideRadiusMm),t=Math.max(0,bend.thicknessMm),k=bend.kFactor;
 const valid=angle>0&&angle<=Math.PI&&t>0&&k>=0&&k<=1;
 if(!valid)warnings.push("زاویه باید بین صفر و ۱۸۰ درجه، ضخامت مثبت و K-factor بین صفر و یک باشد.");
 if(r<t*.5)warnings.push("شعاع داخلی کمتر از نصف ضخامت است؛ حداقل شعاع مجاز باید با جنس و فرایند ساخت بررسی شود.");
 const allowance=angle*(r+k*t),setback=(r+t)*Math.tan(angle/2),deduction=2*setback-allowance;
 return {bendAllowanceMm:allowance,bendDeductionMm:deduction,setbackMm:setback,flatLengthMm:0,valid,warnings};
}
export function calculateSheetMetalPanel(panel:SheetMetalPanel):SheetMetalCalculation&{totalBendAllowanceMm:number;flatBlankLengthMm:number}{
 const warnings:string[]=[];let totalBendAllowanceMm=0,totalDeduction=0;
 for(const bend of panel.bends){const result=calculateSheetMetalBend({...bend,thicknessMm:panel.thicknessMm});totalBendAllowanceMm+=result.bendAllowanceMm;totalDeduction+=result.bendDeductionMm;warnings.push(...result.warnings);}
 if(panel.widthMm<=0||panel.heightMm<=0||panel.thicknessMm<=0)warnings.push("ابعاد ورق و ضخامت باید مثبت باشند.");
 const flatBlankLengthMm=panel.widthMm+panel.heightMm-totalDeduction;
 return {bendAllowanceMm:totalBendAllowanceMm,bendDeductionMm:totalDeduction,setbackMm:panel.bends.reduce((sum,b)=>sum+calculateSheetMetalBend({...b,thicknessMm:panel.thicknessMm}).setbackMm,0),flatLengthMm:flatBlankLengthMm,totalBendAllowanceMm,flatBlankLengthMm,valid:panel.widthMm>0&&panel.heightMm>0&&panel.thicknessMm>0&&panel.bends.every(b=>calculateSheetMetalBend({...b,thicknessMm:panel.thicknessMm}).valid),warnings:[...new Set(warnings)]};
}
export function exportSheetMetalFlatPatternDxf(panel:SheetMetalPanel):string{
 const result=calculateSheetMetalPanel(panel);if(!result.valid)throw new Error("پارامترهای ورق برای تولید الگوی تخت معتبر نیستند.");
 const w=panel.widthMm,h=panel.heightMm,lines=["0","SECTION","2","HEADER","9","$ACADVER","1","AC1015","9","$INSUNITS","70","4","0","ENDSEC","0","SECTION","2","TABLES","0","TABLE","2","LAYER","70","2","0","LAYER","2","CUT","70","0","62","7","6","CONTINUOUS","0","LAYER","2","BEND","70","0","62","3","6","DASHED","0","ENDTAB","0","ENDSEC","0","SECTION","2","ENTITIES","0","LWPOLYLINE","8","CUT","90","4","70","1","10","0","20","0","10",String(w),"20","0","10",String(w),"20",String(h),"10","0","20",String(h)];
 let y=0;for(const bend of panel.bends){const allowance=calculateSheetMetalBend({...bend,thicknessMm:panel.thicknessMm}).bendAllowanceMm;y+=allowance;const lineY=Math.min(h,Math.max(0,y));lines.push("0","LINE","8","BEND","10","0","20",String(lineY),"30","0","11",String(w),"21",String(lineY),"31","0");}
 lines.push("0","ENDSEC","0","EOF");return lines.join("\n")+"\n";
}
