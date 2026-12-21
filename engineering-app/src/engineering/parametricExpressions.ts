export type EngineeringDimension = "scalar" | "length" | "area" | "volume" | "mass" | "time" | "angle" | "speed" | "force" | "power" | "frequency";
export type EngineeringQuantity = { value: number; dimension: EngineeringDimension };
export type EngineeringParameterDefinition = { id: string; name: string; expression: string; dimension?: EngineeringDimension; unit?: string; targetParameter?: string; description?: string };
export type EngineeringExpressionIssue = { parameter: string; code: "syntax" | "unknown-parameter" | "cycle" | "dimension" | "division-by-zero" | "non-finite" | "unsupported-target" | "invalid-value"; message: string };
export type EngineeringExpressionResult = { values: Record<string, EngineeringQuantity>; issues: EngineeringExpressionIssue[] };

type Token = { type: "number" | "identifier" | "operator" | "left" | "right"; value: string };
type Unit = { factor: number; dimension: EngineeringDimension };
const UNITS: Record<string, Unit> = {
  mm:{factor:1,dimension:"length"}, cm:{factor:10,dimension:"length"}, m:{factor:1000,dimension:"length"}, in:{factor:25.4,dimension:"length"}, ft:{factor:304.8,dimension:"length"},
  mm2:{factor:1,dimension:"area"}, cm2:{factor:100,dimension:"area"}, m2:{factor:1e6,dimension:"area"},
  mm3:{factor:1,dimension:"volume"}, cm3:{factor:1000,dimension:"volume"}, m3:{factor:1e9,dimension:"volume"},
  kg:{factor:1,dimension:"mass"}, g:{factor:.001,dimension:"mass"}, t:{factor:1000,dimension:"mass"},
  s:{factor:1,dimension:"time"}, min:{factor:60,dimension:"time"}, h:{factor:3600,dimension:"time"},
  deg:{factor:Math.PI/180,dimension:"angle"}, rad:{factor:1,dimension:"angle"},
  "mm/s":{factor:1,dimension:"speed"}, "m/s":{factor:1000,dimension:"speed"}, N:{factor:1,dimension:"force"}, kN:{factor:1000,dimension:"force"},
  W:{factor:1,dimension:"power"}, kW:{factor:1000,dimension:"power"}, Hz:{factor:1,dimension:"frequency"}, rpm:{factor:1/60,dimension:"frequency"}
};
const tokenize = (source:string):Token[] => {
  const tokens:Token[]=[];let i=0;
  while(i<source.length){
    if(/\s/.test(source[i])){i++;continue;}
    const rest=source.slice(i);
    const number=rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
    if(number){tokens.push({type:"number",value:number[0]});i+=number[0].length;continue;}
    const identifier=rest.match(/^[A-Za-z_][A-Za-z0-9_]*(?:\/[A-Za-z]+)?/);
    if(identifier){tokens.push({type:"identifier",value:identifier[0]});i+=identifier[0].length;continue;}
    const c=source[i++];
    if("+-*/^".includes(c))tokens.push({type:"operator",value:c});
    else if(c==="(")tokens.push({type:"left",value:c});
    else if(c===")")tokens.push({type:"right",value:c});
    else throw new Error("نویسه نامعتبر در عبارت: "+c);
  }
  return tokens;
};
const combineDimension=(a:EngineeringDimension,b:EngineeringDimension,op:"*"|"/"):EngineeringDimension=>{
  if(op==="*"&&a==="scalar")return b;if(op==="*"&&b==="scalar")return a;
  if(op==="/"&&b==="scalar")return a;if(a===b&&op==="/")return "scalar";
  if(op==="*"&&((a==="length"&&b==="length")||(a==="area"&&b==="length")||(a==="length"&&b==="area")))return a==="area"||b==="area"?"volume":"area";
  if(op==="/"&&a==="length"&&b==="time")return "speed";
  throw new Error("ترکیب ابعاد "+a+" و "+b+" مجاز نیست.");
};
function evaluateOne(source:string,scope:Record<string,EngineeringQuantity>):EngineeringQuantity{
  const tokens=tokenize(source);let cursor=0;
  const peek=()=>tokens[cursor],take=()=>tokens[cursor++];
  const primary=():EngineeringQuantity=>{
    const token=take();if(!token)throw new Error("عبارت ناقص است.");
    if(token.type==="operator"&&(token.value==="+"||token.value==="-")){const v=primary();return {...v,value:token.value==="-"?-v.value:v.value};}
    if(token.type==="number"){
      const next=peek();
      if(next?.type==="identifier"&&UNITS[next.value]){take();const unit=UNITS[next.value];return {value:Number(token.value)*unit.factor,dimension:unit.dimension};}
      return {value:Number(token.value),dimension:"scalar"};
    }
    if(token.type==="identifier"){
      const unit=UNITS[token.value];if(unit)return {value:unit.factor,dimension:unit.dimension};
      const value=scope[token.value];if(!value)throw new Error("پارامتر یا واحد ناشناخته: "+token.value);return {...value};
    }
    if(token.type==="left"){const value=expression(0);if(take()?.type!=="right")throw new Error("پرانتز بسته نشده است.");return value;}
    throw new Error("مقدار مورد انتظار بود.");
  };
  const precedence=(op:string)=>op==="+"||op==="-"?1:op==="*"||op==="/"?2:op==="^"?3:0;
  const expression=(minimum:number):EngineeringQuantity=>{
    let left=primary();
    while(peek()?.type==="operator"&&precedence(peek()!.value)>=minimum){
      const op=take()!.value,p=precedence(op),right=expression(p+1);
      if(op==="+"||op==="-"){if(left.dimension!==right.dimension)throw new Error("جمع و تفریق فقط برای ابعاد یکسان مجاز است.");left={value:op==="+"?left.value+right.value:left.value-right.value,dimension:left.dimension};}
      else if(op==="*"||op==="/"){if(op==="/"&&Math.abs(right.value)<1e-15)throw new Error("تقسیم بر صفر.");left={value:op==="*"?left.value*right.value:left.value/right.value,dimension:combineDimension(left.dimension,right.dimension,op)};}
      else {if(right.dimension!=="scalar"||!Number.isInteger(right.value)||right.value<0||right.value>3)throw new Error("توان باید عدد صحیح بین صفر و سه باشد.");const d=right.value;const dim=d===0?"scalar":d===1?left.dimension:d===2&&left.dimension==="length"?"area":d===3&&left.dimension==="length"?"volume":undefined;if(!dim)throw new Error("توان با این بُعد پشتیبانی نمی‌شود.");left={value:left.value**d,dimension:dim};}
    }return left;
  };
  const result=expression(1);if(cursor!==tokens.length)throw new Error("بخش اضافی در انتهای عبارت وجود دارد.");
  if(!Number.isFinite(result.value))throw new Error("نتیجه عدد متناهی نیست.");return result;
}
export function evaluateEngineeringParameters(definitions:EngineeringParameterDefinition[]):EngineeringExpressionResult{
  const issues:EngineeringExpressionIssue[]=[],values:Record<string,EngineeringQuantity>={},byName=new Map<string,EngineeringParameterDefinition>();
  for(const item of definitions){if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(item.name)){issues.push({parameter:item.name,code:"syntax",message:"نام پارامتر باید شناسه انگلیسی معتبر باشد."});continue;}if(byName.has(item.name)){issues.push({parameter:item.name,code:"syntax",message:"نام پارامتر تکراری است."});continue;}byName.set(item.name,item);}
  const state=new Map<string,"visiting"|"done">();
  const resolve=(name:string):EngineeringQuantity|undefined=>{
    if(values[name])return values[name];const definition=byName.get(name);if(!definition)return undefined;
    if(state.get(name)==="visiting"){issues.push({parameter:name,code:"cycle",message:"وابستگی دوری در پارامترها شناسایی شد."});return undefined;}
    state.set(name,"visiting");const scope:Record<string,EngineeringQuantity>={...values};
    for(const dependency of definition.expression.match(/[A-Za-z_][A-Za-z0-9_]*(?:\/[A-Za-z]+)?/g)||[]){if(UNITS[dependency])continue;if(byName.has(dependency)){const resolved=resolve(dependency);if(resolved)scope[dependency]=resolved;}}
    try{const result=evaluateOne(definition.expression,scope);if(definition.dimension&&definition.dimension!==result.dimension)throw new Error("بُعد نتیجه با بُعد تعریف‌شده مطابقت ندارد.");if(definition.unit){const unit=UNITS[definition.unit];if(!unit||unit.dimension!==result.dimension)throw new Error("واحد خروجی با بُعد نتیجه سازگار نیست.");}
      values[name]=result;state.set(name,"done");return result;
    }catch(error){issues.push({parameter:name,code:String(error).includes("ناشناخته")?"unknown-parameter":String(error).includes("صفر")?"division-by-zero":String(error).includes("بُعد")||String(error).includes("ابعاد")?"dimension":"syntax",message:error instanceof Error?error.message:String(error)});state.delete(name);return undefined;}
  };
  for(const name of byName.keys())resolve(name);
  return {values,issues};
}
export function formatEngineeringQuantity(quantity:EngineeringQuantity,unit:string):number{
  const definition=UNITS[unit];if(!definition||definition.dimension!==quantity.dimension)throw new Error("واحد درخواستی با بُعد مقدار سازگار نیست.");return quantity.value/definition.factor;
}
