/* global describe, expect, it */
import { handle } from "./index.js";

const encoder = new TextEncoder();
const digest = async value => [...new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))]
  .map(byte => byte.toString(16).padStart(2, "0")).join("");

function setup() {
  const token = "admin-session";
  const message = { id: "11111111-1111-4111-8111-111111111111", name: "Customer", email: "customer@example.test", subject: "Maintenance", message: "Please help.", status: "new", created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
  const replies = new Map();
  const DB = {
    replies,
    prepare(sql) {
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async first() {
          if (sql.includes("FROM sessions s JOIN users u")) return { id: "owner-id", email: "owner@example.test", full_name: "Owner", phone: null, role: "admin", is_admin: 1, expires_at: Math.floor(Date.now()/1000)+3600, partner_status: null };
          if (sql.includes("SELECT id,name,email,subject FROM public_messages")) return message;
          if (sql.includes("SELECT id,name,phone,email,subject,message,status,created_at,updated_at FROM public_messages WHERE id=?")) return args[0] === message.id ? message : null;
          if (sql.includes("FROM public_message_replies WHERE id=?")) return replies.get(args[0]) || null;
          return null;
        },
        async all() {
          if (sql.includes("FROM public_message_replies WHERE message_id=?")) return { results: [...replies.values()].filter(item => item.message_id === args[0]) };
          return { results: [] };
        },
        async run() {
          if (sql.startsWith("INSERT INTO public_message_replies")) {
            const [id,message_id,admin_user_id,body,email_status,email_error] = args;
            replies.set(id,{id,message_id,admin_user_id,body,email_status,email_error,email_message_id:null,created_at:new Date().toISOString()});
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("UPDATE public_message_replies")) {
            const [email_status,email_message_id,email_error,id] = args;
            Object.assign(replies.get(id),{email_status,email_message_id,email_error});
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("UPDATE public_messages SET status='replied'")) { message.status="replied"; return { meta: { changes: 1 } }; }
          return { meta: { changes: 1 } };
        }
      };
    }
  };
  return {
    token, message, DB,
    env: { DB, ADMIN_OWNER_USER_ID: "owner-id", EMAIL: { send: async mail => ({ delivered: [mail.to], messageId: "mail-123" }) } }
  };
}

async function cookieFor(token) { return "iliana_session=" + token; }

describe("public message admin replies", () => {
  it("sends the reply to the customer and returns persistent history", async () => {
    const state = setup();
    const cookie = await cookieFor(state.token);
    const response = await handle(new Request("https://api.example.test/api/admin/public-messages/" + state.message.id + "/replies", {
      method: "POST", headers: { Cookie: cookie, "content-type": "application/json" }, body: JSON.stringify({ body: "Your request has been received." })
    }), state.env);
    const result = await response.json();
    expect(response.status).toBe(201);
    expect(result.reply.email_status).toBe("sent");
    expect(state.DB.replies.size).toBe(1);
    const detail = await handle(new Request("https://api.example.test/api/admin/public-messages/" + state.message.id, { headers: { Cookie: cookie } }), state.env);
    expect((await detail.json()).replies).toHaveLength(1);
  });

  it("stores the reply and marks email failure when delivery fails", async () => {
    const state = setup();
    state.env.EMAIL.send = async () => { throw new Error("mail unavailable"); };
    const response = await handle(new Request("https://api.example.test/api/admin/public-messages/" + state.message.id + "/replies", {
      method: "POST", headers: { Cookie: await cookieFor(state.token), "content-type": "application/json" }, body: JSON.stringify({ body: "We will contact you." })
    }), state.env);
    const result = await response.json();
    expect(response.status).toBe(201);
    expect(result.reply.email_status).toBe("failed");
    expect(state.DB.replies.size).toBe(1);
  });
});
