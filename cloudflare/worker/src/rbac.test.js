/* global describe, expect, it */
import { handle } from "./index.js";

const encoder=new TextEncoder();
const digest=async value=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(value)))].map(v=>v.toString(16).padStart(2,"0")).join("");

function makeEnv() {
  const users=new Map([
    ["admin-id",{id:"admin-id",email:"admin@example.test",full_name:"Admin",phone:"09120000001",role:"admin",is_admin:1}],
    ["customer-id",{id:"customer-id",email:"customer@example.test",full_name:"Customer",phone:"09120000002",role:"customer",is_admin:0}],
  ]);
  const sessions=new Map();
  const audit=[];
  const DB={
    users,sessions,audit,
    prepare(sql) {
      let args=[];
      return {
        bind(...values){args=values;return this;},
        async first(){
          if(sql.includes("FROM sessions s JOIN users u")){
            const session=sessions.get(args[0]);const u=session&&users.get(session.user_id);
            return u?{...u,expires_at:session.expires_at}:null;
          }
          if(sql.includes("SELECT id,role FROM users WHERE id=?")){const u=users.get(args[0]);return u?{id:u.id,role:u.role}:null;}
          if(sql.includes("SELECT id FROM users WHERE role='admin'"))return [...users.values()].find(u=>u.role==="admin")||null;
          if(sql.includes("SELECT id FROM users WHERE email=?"))return [...users.values()].find(u=>u.email.toLowerCase()===String(args[0]).toLowerCase())||null;
          return null;
        },
        async all(){
          if(sql.includes("FROM users ORDER BY created_at DESC"))return {results:[...users.values()].map(u=>({user_id:u.id,email:u.email,full_name:u.full_name,phone:u.phone,role:u.role,is_admin:u.is_admin}))};
          return {results:[]};
        },
        async run(){
          if(sql.startsWith("UPDATE users SET role=?")){
            const [role,isAdmin,id,requestedRole]=args;const target=users.get(id);
            if(!target)return {meta:{changes:0}};
            if(requestedRole!=="admin"&&target.role==="admin"&&[...users.values()].filter(u=>u.role==="admin").length<=1)return {meta:{changes:0}};
            target.role=role;target.is_admin=isAdmin;return {meta:{changes:1}};
          }
          if(sql.startsWith("INSERT INTO admin_audit_log")){audit.push(args);return {meta:{changes:1}};}
          return {meta:{changes:0}};
        },
      };
    },
  };
  return {DB,ADMIN_OWNER_USER_ID:"admin-id"};
}
async function makeRequest(env,path,token,method="GET",body){
  const raw=token||"";
  env.DB.sessions.set(await digest(raw),{user_id:token==="admin-token"?"admin-id":"customer-id",expires_at:Math.floor(Date.now()/1000)+3600});
  return new Request("https://api.example.test"+path,{method,headers:{Cookie:"iliana_session="+raw,...(body===undefined?{}:{"content-type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)})});
}

describe("Worker role-based access control",()=>{
  it("denies a customer access to administrator user listings",async()=>{
    const env=makeEnv();const req=await makeRequest(env,"/api/admin/users","customer-token");
    const res=await handle(req,env);expect(res.status).toBe(403);
  });
  it("allows an administrator to assign the partner role and records an audit event",async()=>{
    const env=makeEnv();const req=await makeRequest(env,"/api/admin/users/customer-id/role","admin-token","POST",{role:"partner"});
    const res=await handle(req,env);const data=await res.json();
    expect(res.status).toBe(200);expect(data.role).toBe("partner");expect(env.DB.users.get("customer-id").role).toBe("partner");expect(env.DB.audit).toHaveLength(1);
  });
  it("prevents demotion of the last administrator",async()=>{
    const env=makeEnv();const req=await makeRequest(env,"/api/admin/users/admin-id/role","admin-token","POST",{role:"customer"});
    const res=await handle(req,env);expect(res.status).toBe(409);expect(env.DB.users.get("admin-id").role).toBe("admin");
  });
  it("prevents an administrator from changing their own role",async()=>{
    const env=makeEnv();const req=await makeRequest(env,"/api/admin/users/admin-id/role","admin-token","POST",{role:"customer"});
    const response=await handle(req,env);expect(response.status).toBe(409);expect(env.DB.users.get("admin-id").role).toBe("admin");
  });
  it("rejects unknown roles and prevents customer role escalation",async()=>{
    const env=makeEnv();
    const invalid=await handle(await makeRequest(env,"/api/admin/users/customer-id/role","admin-token","POST",{role:"owner"}),env);
    const forbidden=await handle(await makeRequest(env,"/api/admin/users/customer-id/role","customer-token","POST",{role:"admin"}),env);
    expect(invalid.status).toBe(400);expect(forbidden.status).toBe(403);
  });
  it("allows only the owner to send an administrative email test",async()=>{
    const env=makeEnv(),sent=[];
    env.ADMIN_NOTIFICATION_EMAIL="admin@example.test";
    env.EMAIL={send:async message=>{sent.push(message);return {messageId:"<test@example.test>"};}};
    const denied=await handle(await makeRequest(env,"/api/admin/email/test","customer-token","POST",{}),env);
    expect(denied.status).toBe(403);
    const allowed=await handle(await makeRequest(env,"/api/admin/email/test","admin-token","POST",{}),env);
    const data=await allowed.json();
    expect(allowed.status).toBe(200);expect(data.ok).toBe(true);
    expect(sent).toHaveLength(1);expect(sent[0].from.email).toBe("info@ilianalift.ir");
    expect(sent[0].to).toBe("admin@example.test");expect(sent[0].replyTo).toBe("info@ilianalift.ir");
  });
  it("does not attempt email sending when the email binding is missing",async()=>{
    const env=makeEnv();env.ADMIN_NOTIFICATION_EMAIL="admin@example.test";
    const response=await handle(await makeRequest(env,"/api/admin/email/test","admin-token","POST",{}),env);
    expect(response.status).toBe(503);
  });
});
