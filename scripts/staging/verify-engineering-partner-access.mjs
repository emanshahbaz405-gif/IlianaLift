import { createHash, randomBytes } from "node:crypto";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const databaseId = process.env.CLOUDFLARE_DATABASE_ID;
const apiToken = process.env.CLOUDFLARE_API_TOKEN;
const apiBase = String(process.env.STAGING_API_URL || "").replace(/\/$/, "");
if (!accountId || ! databaseId || !apiToken || !apiBase) {
  throw new Error("Missing staging validation environment");
}
if (!apiBase.includes("ilianalift-api-staging.") || databaseId !== "6465c92e-7969-4749-95d7-caafe25c73b8") {
  throw new Error("Refusing to run against a non-staging target");
}

const ownerId = "staging-owner-admin";
const partnerId = "staging-partner-editor";
const pendingPartnerId = "staging-partner-pending";
const otherAdminId = "staging-other-admin";
const tokens = {
  owner: randomBytes(32).toString("hex"),
  partner: randomBytes(32).toString("hex"),
  pending: randomBytes(32).toString("hex"),
  otherAdmin: randomBytes(32).toString("hex")
};
const hash = value => createHash("sha256").update(value).digest("hex");
const sqlQuote = value => "'" + String(value).replace(/'/g, "''") + "'";

async function d1(sql) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ sql })
    }
  );
  const payload = await response.json();
  if (!response.ok || payload.success !== true) {
    throw new Error("Staging D1 query failed: " + JSON.stringify(payload.errors || payload));
  }
  return payload.result?.[0]?.results || [];
}

async function api(method, path, token, body) {
  const response = await fetch(apiBase + path, {
    method,
    headers: {
      Cookie: `iliana_session=${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" })
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = { raw: raw.slice(0, 300) }; }
  return { status: response.status, data };
}

function check(condition, message) {
  if (!condition) throw new Error("Staging API assertion failed: " + message);
}

let projectId = null;
const userIds = [ownerId, partnerId, pendingPartnerId, otherAdminId];
try {
  await d1(`DELETE FROM engineering_projects WHERE user_id=${sqlQuote(ownerId)}`);
  await d1(`DELETE FROM sessions WHERE user_id IN (${userIds.map(sqlQuote).join(",")})`);
  await d1(`DELETE FROM users WHERE id IN (${userIds.map(sqlQuote).join(",")})`);

  const now = Math.floor(Date.now() / 1000);
  await d1(`
    INSERT INTO users (id,email,password_hash,password_salt,full_name,phone,is_admin,role,email_verified)
    VALUES
      (${sqlQuote(ownerId)},'staging-owner@example.test','test-only','test-only','Staging Owner','09000000001',1,'admin',1),
      (${sqlQuote(partnerId)},'staging-partner@example.test','test-only','test-only','Staging Partner','09000000002',0,'partner',1),
      (${sqlQuote(pendingPartnerId)},'staging-pending@example.test','test-only','test-only','Staging Pending Partner','09000000003',0,'partner',1),
      (${sqlQuote(otherAdminId)},'staging-other-admin@example.test','test-only','test-only','Staging Other Admin','09000000004',1,'admin',1)
  `);
  await d1(`
    INSERT INTO partner_applications (user_id,specialty,status)
    VALUES
      (${sqlQuote(partnerId)},'CAD integration test','approved'),
      (${sqlQuote(pendingPartnerId)},'CAD integration test','pending')
  `);
  await d1(`
    INSERT INTO sessions (token_hash,user_id,expires_at)
    VALUES
      (${sqlQuote(hash(tokens.owner))},${sqlQuote(ownerId)},${now + 3600}),
      (${sqlQuote(hash(tokens.partner))},${sqlQuote(partnerId)},${now + 3600}),
      (${sqlQuote(hash(tokens.pending))},${sqlQuote(pendingPartnerId)},${now + 3600}),
      (${sqlQuote(hash(tokens.otherAdmin))},${sqlQuote(otherAdminId)},${now + 3600})
  `);

  const unauthorized = await api("GET", "/api/admin/engineering-projects", tokens.otherAdmin);
  check(unauthorized.status === 403, "non-owner admin must not access owner-only CAD administration");

  const document = {
    schemaVersion: 1,
    equipmentType: "elevator",
    project: {
      schemaVersion: 2,
      id: "staging-cad-model",
      name: "Staging CAD model",
      equipmentType: "elevator",
      revision: 1,
      units: "mm",
      parameters: { floors: 3 }
    }
  };
  const created = await api("POST", "/api/engineering-projects", tokens.owner, {
    name: "Staging partner access verification",
    document
  });
  check(created.status === 201 && typeof created.data.id === "string", "owner must create a CAD project");
  projectId = created.data.id;

  const unassignedRead = await api("GET", `/api/engineering-projects/${projectId}`, tokens.partner);
  check(unassignedRead.status === 404, "unassigned approved partner must not read another owner's CAD project");

  const pendingAccess = await api("GET", "/api/engineering-projects", tokens.pending);
  check(pendingAccess.status === 401, "pending partner must not obtain an authenticated CAD session");

  const assignedView = await api("POST", `/api/admin/engineering-projects/${projectId}/assignments`, tokens.owner, {
    partnerUserId: partnerId,
    accessLevel: "view"
  });
  check(assignedView.status === 200 && assignedView.data.accessLevel === "view", "owner must assign view access");

  const pendingAssignment = await api("POST", `/api/admin/engineering-projects/${projectId}/assignments`, tokens.owner, {
    partnerUserId: pendingPartnerId,
    accessLevel: "edit"
  });
  check(pendingAssignment.status === 404, "unapproved partner must not receive project access");

  const partnerProjects = await api("GET", "/api/engineering-projects", tokens.partner);
  check(partnerProjects.status === 200 && partnerProjects.data.projects.some(item => item.id === projectId && item.accessLevel === "view"), "partner must see the assigned project with view access");

  const viewRead = await api("GET", `/api/engineering-projects/${projectId}`, tokens.partner);
  check(viewRead.status === 200 && viewRead.data.accessLevel === "view" && viewRead.data.snapshot?.document, "view partner must read the assigned CAD snapshot");

  const deniedWrite = await api("PUT", `/api/engineering-projects/${projectId}`, tokens.partner, {
    name: "Unauthorized edit",
    document,
    expectedRevision: 1
  });
  check(deniedWrite.status === 403, "view-only partner must not update a CAD project");

  const assignedEdit = await api("POST", `/api/admin/engineering-projects/${projectId}/assignments`, tokens.owner, {
    partnerUserId: partnerId,
    accessLevel: "edit"
  });
  check(assignedEdit.status === 200 && assignedEdit.data.accessLevel === "edit", "owner must upgrade partner access to edit");

  const updatedDocument = {
    ...document,
    project: { ...document.project, revision: 2, name: "Staging CAD model revised" }
  };
  const allowedWrite = await api("PUT", `/api/engineering-projects/${projectId}`, tokens.partner, {
    name: "Staging partner edit",
    document: updatedDocument,
    expectedRevision: 1
  });
  check(allowedWrite.status === 200 && allowedWrite.data.revision === 2, "edit partner must save a new revision");

  const versions = await api("GET", `/api/engineering-projects/${projectId}/versions`, tokens.partner);
  check(versions.status === 200 && versions.data.versions?.length === 2, "partner must read both owner-scoped project versions");

  const ledger = await d1(`SELECT COUNT(*) AS n FROM engineering_project_snapshots WHERE project_id=${sqlQuote(projectId)} AND user_id=${sqlQuote(ownerId)}`);
  check(Number(ledger[0]?.n) === 2, "partner edits must retain the original project owner on snapshots");

  const assignments = await api("GET", "/api/admin/engineering-project-assignments", tokens.owner);
  check(assignments.status === 200 && assignments.data.assignments.some(item => item.project_id === projectId && item.partner_user_id === partnerId && item.access_level === "edit"), "owner must list current CAD partner assignments");

  const removed = await api("DELETE", `/api/admin/engineering-projects/${projectId}/assignments/${partnerId}`, tokens.owner);
  check(removed.status === 200 && removed.data.removed === 1, "owner must revoke partner access");

  const afterRevoke = await api("GET", `/api/engineering-projects/${projectId}`, tokens.partner);
  check(afterRevoke.status === 404, "revoked partner must lose access immediately");

  console.log(JSON.stringify({
    ok: true,
    tests: [
      "owner-only administration",
      "unassigned-partner isolation",
      "pending-partner session rejection",
      "approved-partner assignment",
      "pending-partner rejection",
      "view access read",
      "view-only write rejection",
      "edit access write",
      "version history read",
      "owner-preserving snapshots",
      "assignment listing",
      "access revocation"
    ],
    projectRevision: allowedWrite.data.revision,
    snapshots: Number(ledger[0].n)
  }, null, 2));
} finally {
  try {
    if (projectId) await d1(`DELETE FROM engineering_projects WHERE id=${sqlQuote(projectId)} AND user_id=${sqlQuote(ownerId)}`);
    await d1(`DELETE FROM sessions WHERE user_id IN (${userIds.map(sqlQuote).join(",")})`);
    await d1(`DELETE FROM users WHERE id IN (${userIds.map(sqlQuote).join(",")})`);
  } catch (error) {
    console.error("Staging fixture cleanup needs review:", String(error?.message || error));
  }
}
