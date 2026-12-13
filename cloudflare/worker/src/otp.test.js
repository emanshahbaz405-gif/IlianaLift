/* global describe, expect, it */
import { handle } from "./index.js";

const encoder=new TextEncoder();
const digest=async value=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(value)))].map(v=>v.toString(16).padStart(2,"0")).join("");

function makeEnv(){
  const challenges=new Map(),limits=new Map(),verifications=new Map(),consultations=new Map();
  const DB={
    challenges,limits,verifications,consultations,
    prepare(sql){
      let args=[];
      return {
        bind(...values){args=values;return this;},
        async first(){
          if(sql.includes("SELECT code_hash,expires_at,attempts FROM otp_challenges")){const row=challenges.get(args[0]);return row?{...row}:null;}
          if(sql.includes("SELECT phone_hash,expires_at FROM otp_verifications"))return verifications.get(args[0])||null;
          if(sql.includes("SELECT attempt_count,last_sent_at FROM otp_send_limits"))return limits.get(args[0])||null;
          if(sql.includes("RETURNING attempt_count")){
            const [key,now,lastSent,limit,cooldownAt]=args;const current=limits.get(key);
            if(!current){limits.set(key,{window_started_at:now,attempt_count:1,last_sent_at:lastSent});return {attempt_count:1};}
            if(current.attempt_count>=limit || (current.last_sent_at!==null&&current.last_sent_at>cooldownAt))return null;
            current.attempt_count++;current.last_sent_at=lastSent;return {attempt_count:current.attempt_count};
          }
          return null;
        },
        async run(){
          if(sql.startsWith("INSERT INTO otp_verifications")){
            const [tokenHash,phoneHash,expiresAt,createdAt]=args;verifications.set(tokenHash,{phone_hash:phoneHash,expires_at:expiresAt,created_at:createdAt});return {meta:{changes:1}};
          }
          if(sql.startsWith("DELETE FROM otp_verifications")){
            const [tokenHash,phoneHash,now]=args;const row=verifications.get(tokenHash);
            if(!row||row.phone_hash!==phoneHash||row.expires_at<=now)return {meta:{changes:0}};
            verifications.delete(tokenHash);return {meta:{changes:1}};
          }
          if(sql.startsWith("INSERT INTO consultation_requests")){
            const [id,name,phone,phoneHash,email,serviceType,message]=args;consultations.set(id,{id,name,phone,phone_hash:phoneHash,email,service_type:serviceType,message,status:"new"});return {meta:{changes:1}};
          }
          if(sql.startsWith("INSERT INTO otp_challenges")){
            const [phoneHash,codeHash,expiresAt,attempts,createdAt]=args;
            challenges.set(phoneHash,{code_hash:codeHash,expires_at:expiresAt,attempts,created_at:createdAt});return {meta:{changes:1}};
          }
          if(sql.startsWith("UPDATE otp_challenges")){
            const [phoneHash,now]=args;const row=challenges.get(phoneHash);
            if(!row||row.expires_at<=now||row.attempts>=3)return {meta:{changes:0}};
            row.attempts++;return {meta:{changes:1}};
          }
          if(sql.startsWith("DELETE FROM otp_challenges")){
            const [phoneHash,codeHash,now]=args;
            const row=challenges.get(phoneHash);
            if(!row || (codeHash!==undefined&&(row.code_hash!==codeHash||row.expires_at<=now)))return {meta:{changes:0}};
            challenges.delete(phoneHash);return {meta:{changes:1}};
          }
          return {meta:{changes:0}};
        },
      };
    },
  };
  return {DB,MELI_USERNAME:"test-user",MELI_PASSWORD:"test-password",MELI_BODY_ID:"123456",OTP_SECRET:"x".repeat(48),__SMS_FETCH:async(_url,options)=>{
    const form=new URLSearchParams(options.body);
    if(!form.get("to")||!form.get("text")||form.get("bodyId")!=="123456")throw new Error("invalid SMS payload");
    return new Response(JSON.stringify({RetStatus:1}),{status:200,headers:{"content-type":"application/json"}});
  }};
}
function request(path,body,ip="203.0.113.7"){
  return new Request("https://api.example.test"+path,{method:"POST",headers:{"content-type":"application/json","CF-Connecting-IP":ip},body:JSON.stringify(body)});
}

describe("contact OTP API",()=>{
  it("normalizes Persian digits and sends a short-lived one-time code through the configured provider",async()=>{
    const env=makeEnv();const response=await handle(request("/send-otp",{phone:"۰۹۱۲۱۲۳۴۵۶۷"}),env);const data=await response.json();
    expect(response.status).toBe(200);expect(data).toEqual({ok:true,expiresIn:120,resendIn:60});
    const key=await digest("09121234567");const challenge=env.DB.challenges.get(key);
    expect(challenge).toBeDefined();expect(challenge.code_hash).toMatch(/^[a-f0-9]{64}$/);expect(challenge.code_hash).not.toMatch(/^\d{6}$/);
  });
  it("rejects invalid phone numbers before calling the SMS provider",async()=>{
    const env=makeEnv();let called=false;env.__SMS_FETCH=async()=>{called=true;return new Response("{}",{status:200});};
    const response=await handle(request("/send-otp",{phone:"02112345678"}),env);
    expect(response.status).toBe(400);expect(called).toBe(false);
  });
  it("verifies the code once and removes the challenge",async()=>{
    const env=makeEnv();const phone="09121234567",phoneHash=await digest(phone),code="123456";
    env.DB.challenges.set(phoneHash,{code_hash:await digest(code+phone+env.OTP_SECRET),expires_at:Math.floor(Date.now()/1000)+120,attempts:0});
    const response=await handle(request("/verify-otp",{phone,code}),env);
    const data=await response.json();expect(response.status).toBe(200);expect(data.ok).toBe(true);expect(data.verificationToken).toMatch(/^[a-f0-9]{64}$/);expect(env.DB.challenges.has(phoneHash)).toBe(false);expect(env.DB.verifications.size).toBe(1);
  });
  it("expires a challenge and limits verification to three attempts",async()=>{
    const env=makeEnv(),phone="09121234567",phoneHash=await digest(phone);
    env.DB.challenges.set(phoneHash,{code_hash:"0".repeat(64),expires_at:Math.floor(Date.now()/1000)+120,attempts:0});
    for(let i=0;i<3;i++){const response=await handle(request("/verify-otp",{phone,code:"000000"}),env);expect([400,429]).toContain(response.status);}
    expect(env.DB.challenges.has(phoneHash)).toBe(false);
  });
  it("stores a consultation only with a matching, unexpired, one-time verification ticket",async()=>{
    const env=makeEnv(),phone="09121234567",phoneHash=await digest(phone),token="a".repeat(64),tokenHash=await digest(token);
    env.DB.verifications.set(tokenHash,{phone_hash:phoneHash,expires_at:Math.floor(Date.now()/1000)+300});
    const body={name:"Test Customer",phone,email:"customer@example.test",serviceType:"elevator installation",message:"Please contact me about a new elevator project.",verificationToken:token};
    const response=await handle(request("/api/consultations",body),env),data=await response.json();
    expect(response.status).toBe(201);expect(data.ok).toBe(true);expect(env.DB.consultations.get(data.id).phone).toBe(phone);expect(env.DB.verifications.has(tokenHash)).toBe(false);
    const replay=await handle(request("/api/consultations",body),env);expect(replay.status).toBe(410);
  });
});
