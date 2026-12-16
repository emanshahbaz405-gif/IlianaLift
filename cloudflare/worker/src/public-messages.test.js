/* global describe, expect, it */
import { handle } from "./index.js";

const encoder = new TextEncoder();
const digest = async value => [...new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))]
  .map(byte => byte.toString(16).padStart(2, "0")).join("");

function makeEnv() {
  const users = new Map([
    ["owner-id", { id: "owner-id", email: "owner@example.test", full_name: "Owner", phone: "09120000001", role: "admin", is_admin: 1 }],
    ["staff-id", { id: "staff-id", email: "staff@example.test", full_name: "Staff", phone: "09120000002", role: "admin", is_admin: 1 }],
  ]);
  const sessions = new Map(), attempts = new Map(), messages = new Map(), otpTickets = new Map(), consultations = new Map(), audit = [], sent = [];
  const DB = {
    messages, audit, sessions, otpTickets, consultations,
    prepare(sql) {
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async first() {
          if (sql.includes("FROM sessions s JOIN users u")) {
            const session = sessions.get(args[0]), user = session && users.get(session.user_id);
            return user ? { ...user, partner_status: null, expires_at: session.expires_at } : null;
          }
          if (sql.includes("SELECT attempt_count FROM auth_attempts WHERE key=?")) {
            const row = attempts.get(args[0]);
            return row ? { attempt_count: row.attempt_count } : null;
          }
          if (sql.includes("SELECT phone_hash,expires_at FROM otp_verifications WHERE token_hash=?")) {
            const ticket = otpTickets.get(args[0]);
            return ticket ? { ...ticket } : null;
          }
          if (sql.includes("SELECT status FROM public_messages WHERE id=?")) {
            const row = messages.get(args[0]);
            return row ? { status: row.status } : null;
          }
          return null;
        },
        async all() {
          if (sql.includes("FROM public_messages")) return { results: [...messages.values()].sort((a,b) => b.created_at.localeCompare(a.created_at)) };
          return { results: [] };
        },
        async run() {
          if (sql.startsWith("INSERT INTO auth_attempts")) {
            const [key, now, expiredAt] = args;
            const current = attempts.get(key);
            attempts.set(key, !current || current.window_started_at < expiredAt
              ? { window_started_at: now, attempt_count: 1 }
              : { ...current, attempt_count: current.attempt_count + 1 });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("DELETE FROM otp_verifications")) {
            const [tokenHash, phoneHash, expiresAt] = args;
            const ticket = otpTickets.get(tokenHash);
            if (!ticket || ticket.phone_hash !== phoneHash || ticket.expires_at <= expiresAt) return { meta: { changes: 0 } };
            otpTickets.delete(tokenHash);
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("INSERT INTO consultation_requests")) {
            const [id,name,phone,phoneHash,email,serviceType,message] = args;
            consultations.set(id,{id,name,phone,phone_hash:phoneHash,email,service_type:serviceType,message,status:"new"});
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("INSERT INTO public_messages")) {
            const [id,name,phone,email,subject,message,ipHash] = args;
            messages.set(id, { id,name,phone,email,subject,message,ip_hash:ipHash,status:"new",created_at:new Date().toISOString(),updated_at:new Date().toISOString() });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("UPDATE public_messages")) {
            const [status,id] = args, row = messages.get(id);
            if (!row) return { meta: { changes: 0 } };
            row.status = status; row.updated_at = new Date().toISOString();
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("INSERT INTO business_audit_log")) { audit.push(args); return { meta: { changes: 1 } }; }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
  return {
    DB, users, sessions, sent, audit,
    ADMIN_OWNER_USER_ID: "owner-id",
    ADMIN_NOTIFICATION_EMAIL: "owner@example.test",
    EMAIL: { send: async message => { sent.push(message); return { delivered: ["owner@example.test"], messageId: "test-message-id" }; } },
  };
}

async function ownerCookie(env, userId = "owner-id") {
  const token = "session-" + userId;
  env.DB.sessions.set(await digest(token), { user_id: userId, expires_at: Math.floor(Date.now()/1000) + 3600 });
  return "iliana_session=" + token;
}

describe("public customer message inbox", () => {
  it("stores an account-free public message and sends an owner notification", async () => {
    const env = makeEnv();
    const response = await handle(new Request("https://api.example.test/api/public-messages", {
      method: "POST",
      headers: { "content-type": "application/json", "CF-Connecting-IP": "203.0.113.40" },
      body: JSON.stringify({ name: "Customer A", phone: "09120000000", email: "", subject: "Lift quotation", message: "Please contact me about a new lift." }),
    }), env);
    const data = await response.json();
    expect(response.status).toBe(201);
    expect(env.DB.messages.size).toBe(1);
    expect(env.sent).toHaveLength(1);
    expect(env.sent[0].from.email).toBe("info@ilianalift.ir");
    expect(env.sent[0].to).toBe("owner@example.test");
    expect(data.id).toBe([...env.DB.messages.keys()][0]);
  });

  it("notifies the owner after a verified consultation is stored", async () => {
    const env = makeEnv();
    const verificationToken = "a".repeat(64);
    const phone = "09120000000";
    env.DB.otpTickets.set(await digest(verificationToken), {
      phone_hash: await digest(phone), expires_at: Math.floor(Date.now()/1000) + 300,
    });
    const response = await handle(new Request("https://api.example.test/api/consultations", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Consultation Customer", phone, email: "customer@example.test", serviceType: "elevator_design", message: "Please review a six-floor lift project.", verificationToken }),
    }), env);
    expect(response.status).toBe(201);
    expect(env.DB.consultations.size).toBe(1);
    expect(env.sent).toHaveLength(1);
    expect(env.sent[0].from.email).toBe("info@ilianalift.ir");
    expect(env.sent[0].to).toBe("owner@example.test");
  });

  it("keeps the inbox and status changes owner-only and audits updates", async () => {
    const env = makeEnv();
    const created = await handle(new Request("https://api.example.test/api/public-messages", {
      method: "POST", headers: { "content-type": "application/json", "CF-Connecting-IP": "203.0.113.41" },
      body: JSON.stringify({ name: "Customer B", email: "customer@example.test", subject: "Support", message: "I need help with maintenance." }),
    }), env);
    const { id } = await created.json();
    const denied = await handle(new Request("https://api.example.test/api/admin/public-messages"), env);
    expect(denied.status).toBe(401);
    const staffCookie = await ownerCookie(env, "staff-id");
    const staff = await handle(new Request("https://api.example.test/api/admin/public-messages", { headers: { Cookie: staffCookie } }), env);
    expect(staff.status).toBe(403);
    const owner = await ownerCookie(env);
    const listed = await handle(new Request("https://api.example.test/api/admin/public-messages", { headers: { Cookie: owner } }), env);
    expect(listed.status).toBe(200);
    expect((await listed.json()).messages).toHaveLength(1);
    const changed = await handle(new Request("https://api.example.test/api/admin/public-messages/" + id + "/status", {
      method: "POST", headers: { Cookie: owner, "content-type": "application/json" }, body: JSON.stringify({ status: "replied" }),
    }), env);
    expect(changed.status).toBe(200);
    expect(env.DB.messages.get(id).status).toBe("replied");
    expect(env.audit).toHaveLength(1);
  });

  it("rejects malformed or unreachable customer contact details", async () => {
    const env = makeEnv();
    const response = await handle(new Request("https://api.example.test/api/public-messages", {
      method: "POST", headers: { "content-type": "application/json", "CF-Connecting-IP": "203.0.113.42" },
      body: JSON.stringify({ name: "Customer C", phone: "", email: "", subject: "Help", message: "Please call me." }),
    }), env);
    expect(response.status).toBe(400);
    expect(env.DB.messages.size).toBe(0);
    expect(env.sent).toHaveLength(0);
  });
});
