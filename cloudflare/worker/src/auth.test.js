/* global describe, expect, it */
import { handle, passwordHash } from "./index.js";

const encoder = new TextEncoder();
const digest = async (value) => {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

function makeAuthEnv() {
  globalThis.fetch = async () => new Response(JSON.stringify({
    success: true, action: "signup", hostname: "preview.example.test",
  }), { status: 200, headers: { "content-type": "application/json" } });
  const users = new Map();
  const sessions = new Map();
  const attempts = new Map();
  const DB = {
    users,
    sessions,
    attempts,
    prepare(sql) {
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async first() {
          if (sql.includes("SELECT id FROM users WHERE email=?")) {
            const user = users.get(String(args[0]).toLowerCase());
            return user ? { id: user.id } : null;
          }
          if (sql.includes("WHERE u.email=? COLLATE NOCASE")) {
            return users.get(String(args[0]).toLowerCase()) || null;
          }
          if (sql.includes("WHERE u.phone=?")) {
            return [...users.values()].find((user) => user.phone === String(args[0])) || null;
          }
          if (sql.includes("SELECT id,email,password_hash,password_salt,full_name,phone,is_admin,role FROM users WHERE email=?")) {
            return users.get(String(args[0]).toLowerCase()) || null;
          }
          if (sql.includes("SELECT attempt_count FROM auth_attempts WHERE key=?")) {
            const row = attempts.get(args[0]);
            return row ? { attempt_count: row.attempt_count } : null;
          }
          if (sql.includes("FROM sessions s JOIN users u")) {
            const session = sessions.get(args[0]);
            if (!session) return null;
            const user = [...users.values()].find((item) => item.id === session.user_id);
            return user ? { ...user, expires_at: session.expires_at } : null;
          }
          return null;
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
          if (sql.startsWith("INSERT INTO users")) {
            const [id, email, password_hash, password_salt, full_name, phone] = args;
            const normalized = String(email).toLowerCase();
            if (users.has(normalized)) throw new Error("UNIQUE constraint failed: users.email");
            users.set(normalized, { id, email: normalized, password_hash, password_salt, full_name, phone, is_admin: 0 });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("INSERT INTO sessions")) {
            const [token_hash, user_id, expires_at] = args;
            sessions.set(token_hash, { user_id, expires_at });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("UPDATE users SET password_hash")) {
            const [password_hash, password_salt, id, oldSalt] = args;
            const user = [...users.values()].find((item) => item.id === id);
            if (!user || user.password_salt !== oldSalt) return { meta: { changes: 0 } };
            user.password_hash = password_hash;
            user.password_salt = password_salt;
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("DELETE FROM sessions")) {
            return { meta: { changes: sessions.delete(args[0]) ? 1 : 0 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
  return { DB, APP_ORIGIN: "https://preview.example.test", TURNSTILE_SECRET: "test-secret", TURNSTILE_HOSTNAMES: "preview.example.test" };
}

function authRequest(path, body, cookieValue) {
  return new Request("https://preview.example.test" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(cookieValue ? { Cookie: cookieValue } : {}),
      Origin: "https://preview.example.test",
      "CF-Connecting-IP": "203.0.113.10",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

const signupPayload = {
  fullName: "Preview User",
  email: "Preview.User@Example.Test",
  phone: "۰۹۱۲۱۲۳۴۵۶۷",
  password: "test-password-only",
  turnstileToken: "test-turnstile-token",
};

describe("authentication security and session lifecycle", () => {
  it("creates a scrypt-protected account and an HttpOnly secure session", async () => {
    const env = makeAuthEnv();
    const response = await handle(authRequest("/api/auth/signup", signupPayload), env);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.user.email).toBe("preview.user@example.test");
    expect(env.DB.users.size).toBe(1);
    const stored = env.DB.users.get("preview.user@example.test");
    expect(stored.password_salt).toMatch(/^scrypt\$16384\$8\$5\$/);
    expect(stored.password_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(stored.password_hash).not.toContain(signupPayload.password);

    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=None");
    const cookieValue = setCookie.split(";")[0];

    const me = await handle(authRequest("/api/auth/me", undefined, cookieValue), env);
    const current = await me.json();
    expect(me.status).toBe(200);
    expect(current.user.email).toBe("preview.user@example.test");
    expect(env.DB.sessions.size).toBe(1);
  });

  it("authenticates the account, rejects a wrong password, and does not create a session for it", async () => {
    const env = makeAuthEnv();
    await handle(authRequest("/api/auth/signup", signupPayload), env);

    const login = await handle(authRequest("/api/auth/login", {
      email: "PREVIEW.USER@example.test",
      password: signupPayload.password,
    }), env);
    expect(login.status).toBe(200);
    expect(login.headers.get("set-cookie")).toContain("HttpOnly");

    const beforeWrongPassword = env.DB.sessions.size;
    const wrong = await handle(authRequest("/api/auth/login", {
      email: signupPayload.email,
      password: "incorrect-password",
    }), env);
    expect(wrong.status).toBe(401);
    expect(env.DB.sessions.size).toBe(beforeWrongPassword);
  });

  it("authenticates with a normalized Iranian mobile number", async () => {
    const env = makeAuthEnv();
    await handle(authRequest("/api/auth/signup", signupPayload), env);

    const login = await handle(authRequest("/api/auth/login", {
      identifier: "۰۹۱۲۱۲۳۴۵۶۷",
      password: signupPayload.password,
    }), env);
    expect(login.status).toBe(200);
    expect(login.headers.get("set-cookie")).toContain("HttpOnly");
  });

  it("upgrades the previous Preview p2c6 hash after a successful login", async () => {
    const env = makeAuthEnv();
    const legacySalt = "p2c6$00112233445566778899aabbccddeeff";
    const legacyHash = await passwordHash("legacy-preview-password", legacySalt);
    env.DB.users.set("legacy@example.test", {
      id: "legacy-user",
      email: "legacy@example.test",
      password_hash: legacyHash,
      password_salt: legacySalt,
      full_name: "Legacy Preview",
      phone: "09120000000",
      is_admin: 0,
    });

    const response = await handle(authRequest("/api/auth/login", {
      email: "legacy@example.test",
      password: "legacy-preview-password",
    }), env);
    expect(response.status).toBe(200);
    expect(env.DB.users.get("legacy@example.test").password_salt).toMatch(/^scrypt\$16384\$8\$5\$/);
  });

  it("does not accept an unrecognized legacy password format", async () => {
    const env = makeAuthEnv();
    env.DB.users.set("old@example.test", {
      id: "old-user",
      email: "old@example.test",
      password_hash: "0".repeat(64),
      password_salt: "00112233445566778899aabbccddeeff",
      full_name: "Old Account",
      phone: "09120000000",
      is_admin: 0,
    });

    const response = await handle(authRequest("/api/auth/login", {
      email: "old@example.test",
      password: "any-password",
    }), env);
    expect(response.status).toBe(503);
    expect((await response.json()).error).toBe("password_reset_required");
  });

  it("rejects requests from an unapproved browser origin", async () => {
    const env = makeAuthEnv();
    const request = new Request("https://preview.example.test/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: "https://attacker.example" },
      body: JSON.stringify(signupPayload),
    });
    const response = await handle(request, env);
    expect(response.status).toBe(403);
    expect(env.DB.users.size).toBe(0);
  });

  it("uses a deterministic scrypt derivation with a per-account salt", async () => {
    const salt = "scrypt$16384$8$5$00112233445566778899aabbccddeeff";
    const first = await passwordHash("test-password-only", salt);
    const second = await passwordHash("test-password-only", salt);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(second).toBe(first);
    expect(await passwordHash("different-password", salt)).not.toBe(first);
  });
});
