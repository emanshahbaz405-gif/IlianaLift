/* global describe, expect, it */
import { handle, validateProjectPayload, passwordHash } from './index.js';

const encoder = new TextEncoder();
const digest = async (value) => {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
};

function makeDatabase() {
  const users = new Map([
    ['user-a', { id: 'user-a', email: 'a@example.test', full_name: 'User A', phone: '09120000001', is_admin: 0 }],
    ['user-b', { id: 'user-b', email: 'b@example.test', full_name: 'User B', phone: '09120000002', is_admin: 0 }],
  ]);
  const sessions = new Map();
  const projects = new Map([['project-a', {
    id: 'project-a', user_id: 'user-a', name: 'Lift A', category: 'passenger',
    specs: JSON.stringify({ stops: 6, cabinWidthMm: 1100 }), schema_version: 1, revision: 1,
    created_at: '2026-12-11T00:00:00.000Z', updated_at: '2026-12-11T00:00:00.000Z',
  }]]);
  const db = {
    users, sessions, projects,
    prepare(sql) {
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async first() {
          if (sql.includes('FROM sessions s JOIN users u')) {
            const session = sessions.get(args[0]);
            const user = session && users.get(session.user_id);
            return user ? { ...user, expires_at: session.expires_at } : null;
          }
          if (sql.includes('FROM elevator_projects WHERE id=? AND user_id=?')) {
            const row = projects.get(args[0]);
            return row && row.user_id === args[1] ? { ...row } : null;
          }
          if (sql.includes('FROM elevator_projects WHERE id=?')) {
            const row = projects.get(args[0]);
            return row ? { ...row } : null;
          }
          return null;
        },
        async all() {
          if (sql.includes('FROM elevator_projects WHERE user_id=?')) {
            return { results: [...projects.values()].filter((row) => row.user_id === args[0]).map((row) => ({ ...row })) };
          }
          return { results: [] };
        },
        async run() {
          if (sql.startsWith('INSERT INTO elevator_projects')) {
            const [id, userId, name, category, specs, schemaVersion] = args;
            projects.set(id, {
              id, user_id: userId, name, category, specs, schema_version: schemaVersion, revision: 1,
              created_at: '2026-12-11T00:02:00.000Z', updated_at: '2026-12-11T00:02:00.000Z',
            });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith('UPDATE elevator_projects')) {
            const [name, category, specs, schemaVersion, id, userId, expected, expectedAgain] = args;
            const row = projects.get(id);
            if (!row || row.user_id !== userId || (expected !== null && row.revision !== expectedAgain)) return { meta: { changes: 0 } };
            Object.assign(row, { name, category, specs, schema_version: schemaVersion, revision: row.revision + 1, updated_at: '2026-12-11T00:01:00.000Z' });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith('DELETE FROM elevator_projects')) {
            const [id, userId] = args;
            const row = projects.get(id);
            if (!row || row.user_id !== userId) return { meta: { changes: 0 } };
            projects.delete(id);
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
  return db;
}

async function makeEnv() {
  const DB = makeDatabase();
  const tokens = { 'user-a': 'token-user-a', 'user-b': 'token-user-b' };
  for (const [userId, token] of Object.entries(tokens)) {
    DB.sessions.set(await digest(token), { user_id: userId, expires_at: Math.floor(Date.now() / 1000) + 3600 });
  }
  return { DB, tokens };
}

function request(path, token, method = 'GET', body) {
  return new Request('https://api.example.test' + path, {
    method,
    headers: {
      Cookie: 'iliana_session=' + token,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

describe('project API ownership and versioning', () => {
  it('returns a versioned domain document to the owner', async () => {
    const env = await makeEnv();
    const response = await handle(request('/api/projects/project-a', env.tokens['user-a']), env);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.schemaVersion).toBe(1);
    expect(data.revision).toBe(1);
    expect(data.document.equipmentType).toBe('elevator');
    expect(data.document.units.length).toBe('mm');
  });

  it('hides another user project from read, update and delete', async () => {
    const env = await makeEnv();
    const read = await handle(request('/api/projects/project-a', env.tokens['user-b']), env);
    const update = await handle(request('/api/projects/project-a', env.tokens['user-b'], 'PUT', {
      name: 'Hijack', category: 'passenger', specs: { stops: 2 }, schemaVersion: 1, expectedRevision: 1,
    }), env);
    const remove = await handle(request('/api/projects/project-a', env.tokens['user-b'], 'DELETE'), env);
    expect([read.status, update.status, remove.status]).toEqual([404, 404, 404]);
    expect(env.DB.projects.get('project-a').name).toBe('Lift A');
  });

  it('increments revision and rejects a stale update', async () => {
    const env = await makeEnv();
    const first = await handle(request('/api/projects/project-a', env.tokens['user-a'], 'PUT', {
      name: 'Lift A revised', category: 'passenger', specs: { stops: 8 }, schemaVersion: 1, expectedRevision: 1,
    }), env);
    expect(first.status).toBe(200);
    expect((await first.json()).revision).toBe(2);
    const stale = await handle(request('/api/projects/project-a', env.tokens['user-a'], 'PUT', {
      name: 'Lost update', category: 'passenger', specs: { stops: 9 }, schemaVersion: 1, expectedRevision: 1,
    }), env);
    expect(stale.status).toBe(409);
    expect(env.DB.projects.get('project-a').name).toBe('Lift A revised');
  });

  it('creates, lists and deletes an owned versioned project', async () => {
    const env = await makeEnv();
    const created = await handle(request('/api/projects', env.tokens['user-a'], 'POST', {
      name: 'New lift', category: 'passenger', specs: { stops: 4 }, schemaVersion: 1,
    }), env);
    const project = await created.json();
    expect(created.status).toBe(201);
    expect(project.schemaVersion).toBe(1);
    expect(project.revision).toBe(1);

    const list = await handle(request('/api/projects', env.tokens['user-a']), env);
    const listed = await list.json();
    expect(list.status).toBe(200);
    expect(listed.projects.some((item) => item.id === project.id)).toBe(true);

    const removed = await handle(request('/api/projects/' + project.id, env.tokens['user-a'], 'DELETE'), env);
    expect(removed.status).toBe(200);
    expect(env.DB.projects.has(project.id)).toBe(false);
  });

  it('rejects unsupported schema versions and unsafe parameter shapes', () => {
    expect(validateProjectPayload({ name: 'Test', category: 'passenger', schemaVersion: 7, specs: { stops: 6 } })).toBeNull();
    expect(validateProjectPayload({ name: 'Test', category: 'passenger', specs: { nested: { value: 1 } } })).toBeNull();
    expect(validateProjectPayload({ name: 'Test', category: 'passenger', specs: { stops: Infinity } })).toBeNull();
  });
});

describe('preview-only signup page', () => {
  it('serves the registration form only when the preview flag is enabled', async () => {
    const env = await makeEnv();
    const disabled = await handle(new Request('https://api.example.test/register'), env);
    expect(disabled.status).toBe(404);

    env.PREVIEW_SIGNUP_ENABLED = 'true';
    const enabled = await handle(new Request('https://api.example.test/register'), env);
    const html = await enabled.text();
    expect(enabled.status).toBe(200);
    expect(enabled.headers.get('content-type')).toContain('text/html');
    expect(enabled.headers.get('cache-control')).toBe('no-store');
    expect(enabled.headers.get('x-robots-tag')).toContain('noindex');
    expect(html).toContain('ساخت حساب کاربری');
    expect(html).toContain('/api/auth/signup');
    expect(html).toContain('payload.phone');
    expect(html).toContain('payload.email');
    const slash = String.fromCharCode(92);
    expect(html).toContain(slash + 'd{9}');
    expect(html).not.toContain(slash + slash + 'd{9}');
    expect(html).toContain(slash + 's@');
    expect(html).not.toContain(slash + slash + 's@');
  });
});


describe('Worker-compatible password hashing', () => {
  it('derives a deterministic 256-bit hash with the six-round 100k PBKDF2 scheme', async () => {
    const salt = 'p2c6$00112233445566778899aabbccddeeff';
    const first = await passwordHash('test-password-only', salt);
    const second = await passwordHash('test-password-only', salt);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(second).toBe(first);
    expect(await passwordHash('different-password', salt)).not.toBe(first);
  });
});
