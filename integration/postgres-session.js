"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { generateKeyPairSync, randomBytes, randomUUID, createPublicKey } = require("node:crypto");
const { once } = require("node:events");
const { Client } = require("pg");
const jwt = require("jsonwebtoken");
const mail = require("nodemailer");

// Use only a loopback PostgreSQL and an independently generated database name.
// An inherited DATABASE_URL must never select the test's cleanup target.
test("customer registers, verifies email, opens dashboard, refreshes and signs out against PostgreSQL", async t => {
  const port = Number(process.env.TEST_PG_PORT || 5432);
  assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
  const database = "takatak_ci_" + randomUUID().replaceAll("-", "");
  const conn = new URL("postgresql://127.0.0.1/postgres");
  conn.port = String(port);
  conn.username = process.env.TEST_PG_USER || "postgres";
  conn.password = process.env.TEST_PG_PASSWORD || "";
  const admin = new Client({ connectionString: conn.href, connectionTimeoutMillis: 3000 });
  await admin.connect();
  await admin.query('CREATE DATABASE "' + database + '"');
  conn.pathname = database;
  const db = require("../config/connectDb");
  let server;
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    await db.close();
    try { await admin.query('DROP DATABASE "' + database + '"'); } finally { await admin.end(); }
  });
  const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
  Object.assign(process.env, {
    DATABASE_URL: conn.href,
    NODE_ENV: "production",
    JWT_PRIVATE_KEY: keys.privateKey.export({ type: "pkcs8", format: "pem" }),
    JWT_PUBLIC_KEY: keys.publicKey.export({ type: "spki", format: "pem" }),
    JWT_KEY_ID: "ci-session", ISSUER: "https://issuer.example.test",
    PASSWORD_ENCRYPT_SECRET: randomBytes(32).toString("hex"),
    SENDER_EMAIL: "service@example.test", SMTP_HOST: "smtp.example.test", SMTP_PORT: "587", SMTP_USER: "ci-user", SMTP_PASSWORD: "ci-only",
    TAKATAK_LEGACY_AUTH_RETIRED: "false", UPMIND_KEY: "", UPMIND_BRAND_ID: "",
  });

  let otp;
  const email = "customer@example.test";
  t.mock.method(mail, "createTransport", () => ({ sendMail: async message => {
    assert.equal(message.to, email);
    otp = message.text.match(/\b\d{6}\b/)[0];
  } }));

  const { app } = require("../index");
  await Promise.all([db.initialize(), db.initialize()]);
  const fs = require("node:fs/promises");
  const os = require("node:os");
  const path = require("node:path");
  const { importArchive } = require("../scripts/import-archive");
  const { auditPhones } = require("../scripts/audit-legacy-phone-identities");
  const { auditSessions } = require("../scripts/audit-session-ttl");
  const { auditCutover } = require("../scripts/audit-cutover-readiness");
  const Session = require("../models/Session");
  const Users = require("../models/User");
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "takatak-archive-"));
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  const usersFile = path.join(temp, "users.ndjson");
  const sessionsFile = path.join(temp, "sessions.ndjson");
  const archived = { _id: { $oid: "507f1f77bcf86cd799439011" }, firstName: "Archived", lastName: "Customer",
    role: "user", isVerified: true, email: "ARCHIVED@example.test", phone: "5145550102" };
  await fs.writeFile(usersFile, JSON.stringify(archived) + "\n");
  const expired = { _id: randomUUID(), userId: archived._id, refreshHash: "archived-digest",
    expiresAt: { $date: "2020-01-01T00:00:00Z" } };
  await fs.writeFile(sessionsFile, JSON.stringify({ ...expired, userId: "missing-owner" }));
  // Direct imports must enforce the same read-only preflight; no DB FK failure is relied on.
  await assert.rejects(importArchive(usersFile, sessionsFile), { code: "ARCHIVE_PREFLIGHT_FAILED" });
  assert.equal((await auditPhones()).totalAccounts, 0);
  assert.equal((await auditCutover()).readyForManualReconciliation, false, "a rolled-back import cannot yield a cutover receipt");
  await fs.writeFile(sessionsFile, JSON.stringify(expired));
  assert.deepEqual(await importArchive(usersFile, sessionsFile), { users: 1, sessions: 1, alreadyImported: false });
  assert.deepEqual(await auditCutover(), {
    schemaVersion: 1, users: 1, sessions: 1, importReceipts: 1,
    verifiedUsers: 1, readyForManualReconciliation: true,
    productionApproved: false,
    nextAction: "Compare original archive counts and ownership with this database, verify JWT rotation and customer login before approving LIVE traffic.",
  });
  assert.equal((await importArchive(usersFile, sessionsFile)).alreadyImported, true);
  assert.equal((await Users.findById(archived._id.$oid)).phone, "+15145550102");
  assert.deepEqual(await auditSessions(), { total: 1, expired: 1, expiryIndex: true, healthy: true });
  // A matching index name on createdAt must not be mistaken for expiry
  // coverage; run this only against the randomly named disposable CI DB.
  await db.query('DROP INDEX takatak_backend.sessions_expiry_idx');
  await db.query('CREATE INDEX sessions_expiry_idx ON takatak_backend.sessions ("createdAt")');
  assert.deepEqual(await auditSessions(), { total: 1, expired: 1, expiryIndex: false, healthy: false });
  await db.query('DROP INDEX takatak_backend.sessions_expiry_idx');
  // Equivalent valid indexes need not use the old conventional index name.
  await db.query('CREATE INDEX sessions_actual_expiry_idx ON takatak_backend.sessions ("expiresAt")');
  assert.deepEqual(await auditSessions(), { total: 1, expired: 1, expiryIndex: true, healthy: true });
  await Session.purgeExpired();
  assert.equal((await auditSessions()).total, 0);
  assert.equal((await auditPhones()).healthy, true);
  const { acquireProvisionLease, beginProvisionAttempt, persistProvisionedClient, releaseProvisionLease } =
    require("../utils/upmindProvisionLease");
  const owner = archived._id.$oid;
  const claimsForOwner = await Promise.all([acquireProvisionLease(Users, owner), acquireProvisionLease(Users, owner)]);
  const [lease] = claimsForOwner.filter(Boolean);
  assert.equal(claimsForOwner.filter(Boolean).length, 1);
  assert.equal(await beginProvisionAttempt(Users, owner, lease), true);
  assert.equal(await beginProvisionAttempt(Users, owner, lease), false);
  assert.equal(await persistProvisionedClient(Users, owner, randomUUID(), "wrong"), false);
  assert.equal(await persistProvisionedClient(Users, owner, lease, "existing-link"), true);
  await releaseProvisionLease(Users, owner, lease);
  assert.equal((await Users.findById(owner).select("+upmindClientId")).upmindClientId, "existing-link");

  const { reserveLegacyOtpRequest } = require("../utils/legacyOtpIssuance");
  const { reserveEmailOtpAttempt } = require("../utils/emailOtpAttempts");
  const issue = () => reserveLegacyOtpRequest(Users, owner, { emailHash: "test-hash" });
  assert.deepEqual((await Promise.all([issue(), issue()])).sort(), [false, true]);
  const pending = await Users.findById(owner).select("+userotp");
  const attempts = await Promise.all(Array.from({ length: 8 }, () => reserveEmailOtpAttempt(Users, pending)));
  assert.equal(attempts.filter(Boolean).length, 5);
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const post = (path, body, headers) => fetch(base + path, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const dashboard = token => fetch(base + "/user/dashboard", {
    headers: { authorization: "Bearer " + token },
  });
  function cookies(response) {
    const values = response.headers.getSetCookie();
    assert.equal(values.length, 2);
    for (const value of values) {
      assert.match(value, /; HttpOnly/i);
      assert.match(value, /; Secure/i);
    }
    return values.map(value => value.split(";")[0]).join("; ");
  }

  assert.equal((await fetch(base + "/health/ready")).status, 200);
  const registered = await post("/auth/register", {
    email, username: "customer", firstName: "Customer", lastName: "Test",
    phone: "(514) 555-0101", password: randomBytes(24).toString("hex"),
  });
  assert.equal(registered.status, 201);
  const { userId } = await registered.json();
  assert.equal((await Users.findById(userId)).phone, "+15145550101");
  assert.ok(otp);
  const verifications = await Promise.all([post("/auth/verify-otp", { email, otp }), post("/auth/verify-otp", { email, otp })]);
  assert.equal(verifications.filter(response => response.status === 200).length, 1);
  const verified = verifications.find(response => response.status === 200);
  assert.equal(verified.status, 200);
  const originalCookies = cookies(verified);
  const { token } = await verified.json();
  const jwks = await fetch(base + "/auth/well-known/jwks.json");
  assert.equal(jwks.status, 200);
  const [key] = (await jwks.json()).keys;
  assert.equal(key.kid, process.env.JWT_KEY_ID);
  const claims = jwt.verify(token, createPublicKey({ key, format: "jwk" }), {
    algorithms: ["RS256"], issuer: process.env.ISSUER,
  });
  assert.equal(claims.sub, userId);

  const summary = await dashboard(token);
  assert.equal(summary.status, 200);
  const profile = await summary.json();
  assert.equal(profile.user.id, userId);
  assert.equal(profile.user.email, email);
  assert.equal(profile.integrationStatus, "not_linked");

  const rotations = await Promise.all([post("/auth/refresh", {}, { cookie: originalCookies }),
    post("/auth/refresh", {}, { cookie: originalCookies })]);
  assert.deepEqual(rotations.map(response => response.status).sort(), [200, 401]);
  const refreshed = rotations.find(response => response.status === 200);
  assert.equal(refreshed.status, 200);
  const rotatedCookies = cookies(refreshed);
  assert.ok(rotatedCookies !== originalCookies);
  const { accessToken } = await refreshed.json();
  const refreshedClaims = jwt.verify(accessToken, createPublicKey({ key, format: "jwk" }), {
    algorithms: ["RS256"], issuer: process.env.ISSUER,
  });
  assert.equal(refreshedClaims.sub, userId);
  assert.ok(claims.jti && refreshedClaims.jti && claims.jti !== refreshedClaims.jti);
  assert.ok(refreshedClaims.sid === claims.sid);
  assert.equal(refreshedClaims.email, email);
  assert.equal(refreshedClaims.role, claims.role);
  assert.equal((await dashboard(accessToken)).status, 200);
  const listed = await fetch(base + "/user/sessions", {
    headers: { authorization: "Bearer " + accessToken },
  });
  assert.equal(listed.status, 200);
  assert.ok((await listed.json()).sessions.some(s => s.current && s.id === claims.sid));

  // Exercise real PostgreSQL keyset pagination with 51 tied timestamps.
  // The UUID tie-breaker and six-digit cursor precision must reach every row once.
  const tieTime = "2026-12-01T12:00:00.123456Z";
  const syntheticIds = [];
  for (let index = 0; index < 51; index += 1) {
    const id = randomUUID();
    syntheticIds.push(id);
    await db.query(`
      INSERT INTO takatak_backend.sessions
        (_id, "userId", "refreshHash", "createdAt", "lastActivity", "expiresAt", revoked, "deviceInfo", ip)
      VALUES ($1::uuid, $2, $3, $4::timestamptz, $4::timestamptz, $5::timestamptz, false, $6, $7)
    `, [id, userId, randomBytes(32).toString("hex"), tieTime, "2030-01-01T00:00:00.000Z", "Synthetic session " + index, "192.0.2.1"]);
  }
  const firstPageResponse = await fetch(base + "/user/sessions?limit=50", {
    headers: { authorization: "Bearer " + accessToken },
  });
  assert.equal(firstPageResponse.status, 200);
  const firstPage = await firstPageResponse.json();
  assert.equal(firstPage.sessions.length, 50);
  assert.equal(firstPage.hasMore, true);
  assert.equal(typeof firstPage.nextCursor, "string");
  const secondPageResponse = await fetch(base + "/user/sessions?cursor=" + encodeURIComponent(firstPage.nextCursor), {
    headers: { authorization: "Bearer " + accessToken },
  });
  assert.equal(secondPageResponse.status, 200);
  const secondPage = await secondPageResponse.json();
  assert.equal(secondPage.sessions.length, 2);
  assert.equal(secondPage.hasMore, false);
  assert.equal(secondPage.nextCursor, null);
  const allSessionIds = [...firstPage.sessions, ...secondPage.sessions].map(session => session.id);
  assert.equal(new Set(allSessionIds).size, 52);
  for (const id of syntheticIds) assert.ok(allSessionIds.includes(id));
  assert.ok(allSessionIds.includes(claims.sid));
  assert.equal(JSON.stringify([firstPage, secondPage]).includes("192.0.2.1"), false);
  assert.equal(JSON.stringify([firstPage, secondPage]).includes("refreshHash"), false);

  assert.equal((await post("/auth/refresh", {}, { cookie: originalCookies })).status, 401);
  const logout = await post("/auth/logout", {}, { authorization: "Bearer " + accessToken });
  assert.equal(logout.status, 200);
  assert.equal((await dashboard(accessToken)).status, 401);
  assert.equal((await post("/auth/refresh", {}, { cookie: rotatedCookies })).status, 401);
});
