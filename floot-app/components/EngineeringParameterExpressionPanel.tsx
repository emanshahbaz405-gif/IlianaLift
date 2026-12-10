import React, { useMemo, useState } from "react";
import type { EngineeringProjectModel } from "../helpers/engineeringProjectModel";
import { evaluateProjectParameters, updateEngineeringParameterDefinitions } from "../helpers/engineeringProjectModel";
import type { EngineeringParameterDefinition } from "../helpers/parametricExpressions";
import styles from "./EngineeringParameterExpressionPanel.module.css";
type Props={project:EngineeringProjectModel;onChange:(project:EngineeringProjectModel)=>void};
export default function EngineeringParameterExpressionPanel({project,onChange}:Props){
 const [name,setName]=useState("shaftWidth");const [expression,setExpression]=useState("1800 mm");const [dimension,setDimension]=useState<EngineeringParameterDefinition["dimension"]>("length");
 const result=useMemo(()=>evaluateProjectParameters(project),[project.parametricDefinitions]);const definitions=project.parametricDefinitions||[];
 const add=()=>{const cleanName=name.trim();if(!cleanName||!expression.trim())return;const next=[...definitions.filter(item=>item.name!==cleanName),{id:crypto.randomUUID(),name:cleanName,expression:expression.trim(),dimension}];onChange(updateEngineeringParameterDefinitions(project,next));};
 const remove=(id:string)=>onChange(updateEngineeringParameterDefinitions(project,definitions.filter(item=>item.id!==id)));
 return <section className={styles.panel} dir="rtl"><header><div><small>PARAMETRIC EXPRESSIONS / SI-AWARE</small><h3>پارامترهای نام‌دار و روابط مهندسی</h3></div><span>{definitions.length} تعریف</span></header>
 <p>عبارت‌ها بدون eval محاسبه می‌شوند؛ واحدهای ناسازگار، نام‌های ناشناخته و وابستگی‌های دوری گزارش می‌شوند. واحد پایه طول در مدل میلی‌متر است.</p>
 <div className={styles.form}><label>نام انگلیسی<input value={name} onChange={event=>setName(event.target.value)} placeholder="shaftWidth"/></label><label>عبارت<input value={expression} onChange={event=>setExpression(event.target.value)} placeholder="carWidth + 200 mm"/></label>
 <label>بُعد مورد انتظار<select value={dimension||"scalar"} onChange={event=>setDimension(event.target.value as EngineeringParameterDefinition["dimension"])}>{["scalar","length","area","volume","mass","time","angle","speed","force","power","frequency"].map(value=><option key={value} value={value}>{value}</option>)}</select></label><button type="button" onClick={add}>ثبت پارامتر</button></div>
 {definitions.length===0?<div className={styles.empty}>هنوز پارامتر سفارشی تعریف نشده است.</div>:<div className={styles.rows}>{definitions.map(item=>{const value=result.values[item.name];const issue=result.issues.find(entry=>entry.parameter===item.name);return <article key={item.id}><div><b>{item.name}</b><code>{item.expression}</code></div><span>{issue?issue.message:value?`${Number(value.value.toFixed(4))} · ${value.dimension}`:"در انتظار وابستگی"}</span><button type="button" onClick={()=>remove(item.id)}>حذف</button></article>;})}</div>}</section>;
}