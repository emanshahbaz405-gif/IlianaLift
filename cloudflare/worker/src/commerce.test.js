/* global describe, expect, it */
import { handle } from "./index.js";
const encoder=new TextEncoder();
const digest=async value=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(value)))].map(v=>v.toString(16).padStart(2,"0")).join("");
const now=()=>Math.floor(Date.now()/1000);
function makeEnv(){
 const users=new Map([
  ["customer-id",{id:"customer-id",email:"customer@example.test",full_name:"Customer",phone:"09120000001",role:"customer",is_admin:0}],
  ["admin-id",{id:"admin-id",email:"admin@example.test",full_name:"Admin",phone:"09120000002",role:"admin",is_admin:1}],
  ["partner-id",{id:"partner-id",email:"partner@example.test",full_name:"Partner",phone:"09120000003",role:"partner",is_admin:0}],
 ]);
 const sessions=new Map(),projects=new Map([["22222222-2222-4222-8222-222222222222",{id:"22222222-2222-4222-8222-222222222222",user_id:"customer-id"}]]);
 const inquiries=new Map(),quotations=new Map(),orders=new Map(),afterSales=new Map(),audit=[];
 const DB={users,sessions,projects,inquiries,quotations,orders,afterSales,audit,prepare(sql){
  let args=[];
  return {
   bind(...values){args=values;return this;},
   async first(){
    if(sql.includes("FROM sessions s JOIN users u")){const s=sessions.get(args[0]),u=s&&users.get(s.user_id);return u?{...u,partner_status:u.role==="partner"?"approved":null,expires_at:s.expires_at}:null;}
    if(sql.includes("SELECT id FROM users WHERE id=? AND role='customer'")){const u=users.get(args[0]);return u&&u.role==="customer"?{id:u.id}:null;}
    if(sql.includes("SELECT id FROM elevator_projects WHERE id=? AND user_id=?")){const p=projects.get(args[0]);return p&&p.user_id===args[1]?{id:p.id}:null;}
    if(sql.includes("SELECT id,user_id,status FROM price_inquiries WHERE id=?")){const r=inquiries.get(args[0]);return r?{id:r.id,user_id:r.user_id,status:r.status}:null;}
    if(sql.includes("SELECT COALESCE(MAX(revision),0) AS revision FROM quotations"))return {revision:[...quotations.values()].filter(q=>q.inquiry_id===args[0]).reduce((m,q)=>Math.max(m,q.revision),0)};
    if(sql.includes("SELECT id,customer_id,quote_number,total_amount,currency,valid_until,status FROM quotations")){const q=quotations.get(args[0]);return q&&q.customer_id===args[1]?{...q}:null;}
    return null;
   },
   async all(){
    if(sql.includes("FROM price_inquiries")){const rows=[...inquiries.values()];return {results:sql.includes("COALESCE(p.is_internal,0)=0")||sql.includes("COALESCE(is_internal,0)=0")?rows.filter(row=>!row.is_internal):rows};}
    if(sql.includes("FROM quotations"))return {results:[...quotations.values()]};
    if(sql.includes("FROM orders"))return {results:[...orders.values()]};
    if(sql.includes("FROM after_sales_services"))return {results:[...afterSales.values()]};
    return {results:[]};
   },
   async run(){
    if(sql.startsWith("INSERT INTO price_inquiries")){const [id,userId,category,specsJson,message]=args;inquiries.set(id,{id,user_id:userId,category,specs_json:specsJson,message,status:"new",is_internal:/is_internal/.test(sql)?1:0});return {meta:{changes:1}};}
    if(sql.startsWith("INSERT INTO quotations")){const [id,inquiryId,customerId,quoteNumber,revision,itemsJson,total,currency,validUntil,notes,createdBy]=args;quotations.set(id,{id,inquiry_id:inquiryId,customer_id:customerId,quote_number:quoteNumber,revision,items_json:itemsJson,total_amount:total,currency,valid_until:validUntil,notes,status:"sent",created_by:createdBy});return {meta:{changes:1}};}
    if(sql.startsWith("UPDATE price_inquiries")){const r=inquiries.get(args[0]);if(!r)return {meta:{changes:0}};r.status="quoted";return {meta:{changes:1}};}
    if(sql.startsWith("UPDATE quotations SET status=?")){const [status,id,customerId]=args;const r=quotations.get(id);if(!r||r.customer_id!==customerId||r.status!=="sent")return {meta:{changes:0}};r.status=status;return {meta:{changes:1}};}
    if(sql.startsWith("INSERT INTO orders")){const [id,quoteId,customerId,number,total,currency]=args;if([...orders.values()].some(o=>o.quotation_id===quoteId))throw new Error("UNIQUE constraint failed: orders.quotation_id");orders.set(id,{id,quotation_id:quoteId,customer_id:customerId,order_number:number,total_amount:total,currency,status:"pending"});return {meta:{changes:1}};}
    if(sql.startsWith("INSERT INTO after_sales_services")){const [id,projectId,customerId,serviceType,description]=args;afterSales.set(id,{id,project_id:projectId,customer_id:customerId,service_type:serviceType,description,status:"new"});return {meta:{changes:1}};}
    if(sql.startsWith("INSERT INTO business_audit_log")){audit.push(args);return {meta:{changes:1}};}
    return {meta:{changes:0}};
   },
  };
 }};
 return {DB,ADMIN_OWNER_USER_ID:"admin-id"};
}
async function authedRequest(env,userId,path,body,method="POST"){
 const token="test-session-"+userId;
 env.DB.sessions.set(await digest(token),{user_id:userId,expires_at:now()+3600});
 return new Request("https://api.example.test"+path,{method,headers:{Cookie:"iliana_session="+token,"content-type":"application/json","CF-Connecting-IP":"203.0.113.11"},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
describe("commercial workflow API",()=>{
 it("lets customers create price inquiries and blocks partners",async()=>{
  const env=makeEnv(),body={category:"passenger",specs:{capacity:8,floors:6},message:"Please provide a preliminary price."};
  const sent=[];env.ADMIN_NOTIFICATION_EMAIL="admin@example.test";env.EMAIL={send:async message=>{sent.push(message);return {delivered:["admin@example.test"]};}};
  const created=await handle(await authedRequest(env,"customer-id","/api/price-inquiries",body),env);
  expect(created.status).toBe(201);expect(env.DB.inquiries.size).toBe(1);
  expect(sent).toHaveLength(1);expect(sent[0].from.email).toBe("info@ilianalift.ir");expect(sent[0].to).toBe("admin@example.test");
  const blocked=await handle(await authedRequest(env,"partner-id","/api/price-inquiries",body),env);
  expect(blocked.status).toBe(403);
 });
 it("lets an admin issue a quote and the owning customer accept it once",async()=>{
  const env=makeEnv();env.DB.inquiries.set("11111111-1111-4111-8111-111111111111",{id:"11111111-1111-4111-8111-111111111111",user_id:"customer-id",status:"new"});
  const quoteBody={currency:"IRR",items:[{description:"Passenger lift package",quantity:1,unitPrice:1250000000}],notes:"Valid for 14 days."};
  const quoteResponse=await handle(await authedRequest(env,"admin-id","/api/admin/price-inquiries/11111111-1111-4111-8111-111111111111/quotation",quoteBody),env);
  const quoteData=await quoteResponse.json();expect(quoteResponse.status).toBe(201);expect(quoteData.revision).toBe(1);
  const acceptPath="/api/quotations/"+quoteData.id+"/accept";
  const accepted=await handle(await authedRequest(env,"customer-id",acceptPath,{}),env);
  expect(accepted.status).toBe(201);expect(env.DB.orders.size).toBe(1);
  const replay=await handle(await authedRequest(env,"customer-id",acceptPath,{}),env);
  expect(replay.status).toBe(409);
 });
 it("allows an admin to issue a standalone quote for a registered customer without exposing an inquiry",async()=>{
  const env=makeEnv();
  const response=await handle(await authedRequest(env,"admin-id","/api/admin/quotations",{customerId:"customer-id",currency:"EUR",items:[{description:"Standalone controller",quantity:2,unitPrice:125}]}),env);
  const data=await response.json();
  expect(response.status).toBe(201);
  expect(data.quoteNumber).toMatch(/^ILQ-/);
  expect(env.DB.quotations.size).toBe(1);
  const quote=[...env.DB.quotations.values()][0];
  expect(quote.customer_id).toBe("customer-id");
  expect(quote.inquiry_id).toBeTruthy();
  expect(env.DB.inquiries.get(quote.inquiry_id).is_internal).toBe(1);
  const adminInquiryList=await handle(await authedRequest(env,"admin-id","/api/admin/price-inquiries",undefined,"GET"),env);
  expect((await adminInquiryList.json()).inquiries).toHaveLength(0);
  const customerInquiryList=await handle(await authedRequest(env,"customer-id","/api/price-inquiries",undefined,"GET"),env);
  expect((await customerInquiryList.json()).inquiries).toHaveLength(0);
  const denied=await handle(await authedRequest(env,"customer-id","/api/admin/quotations",{customerId:"partner-id",items:[{description:"x",quantity:1,unitPrice:1}]}),env);
  expect(denied.status).toBe(403);
 });
 it("only allows customers to request after-sales service for their own project",async()=>{
  const env=makeEnv(),body={projectId:"22222222-2222-4222-8222-222222222222",serviceType:"maintenance",description:"Please schedule annual maintenance."};
  const created=await handle(await authedRequest(env,"customer-id","/api/after-sales-services",body),env);
  expect(created.status).toBe(201);expect(env.DB.afterSales.size).toBe(1);
  const blocked=await handle(await authedRequest(env,"partner-id","/api/after-sales-services",body),env);
  expect(blocked.status).toBe(403);
 });
});
