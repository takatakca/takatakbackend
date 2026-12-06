"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const db = require("../config/connectDb");
const Session = require("../models/Session");
const {
  listUserSessions,
  revokeUserSession,
  revokeOtherUserSessions,
} = require("../controller/userSessions");

const OWNER = "507f1f77bcf86cd799439011";
const CURRENT = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

function response() {
  return {
    headers: {},
    statusCode: 200,
    set(name, value) { this.headers[name] = value; return this; },
    status(value) { this.statusCode = value; return this; },
    json(value) { this.body = value; return this; },
  };
}
function request(extra = {}) {
  return { user: { id: OWNER, sid: CURRENT }, params: {}, ...extra };
}

test("session inventory returns only the authenticated user's safe session fields", async t => {
  t.mock.method(Session, "listActiveForUser", async owner => {
    assert.equal(owner, OWNER);
    return [{
      _id: CURRENT, createdAt: "created", lastActivity: "active",
      expiresAt: "expires", deviceInfo: "Browser\nDevice", ip: "192.0.2.1",
      refreshHash: "never-return-this",
    }, {
      _id: OTHER, createdAt: "created-2", lastActivity: "active-2",
      expiresAt: "expires-2", deviceInfo: "Second device",
    }];
  });
  const res = response();
  await listUserSessions(request(), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers["Cache-Control"], "private, no-store");
  assert.deepEqual(res.body.sessions, [
    { id: CURRENT, createdAt: "created", lastActivity: "active",
      expiresAt: "expires", deviceInfo: "Browser Device", current: true },
    { id: OTHER, createdAt: "created-2", lastActivity: "active-2",
      expiresAt: "expires-2", deviceInfo: "Second device", current: false },
  ]);
  assert.equal(JSON.stringify(res.body).includes("192.0.2.1"), false);
  assert.equal(JSON.stringify(res.body).includes("never-return-this"), false);
});

test("session inventory rejects missing authenticated owner before database access", async t => {
  t.mock.method(Session, "listActiveForUser", async () => {
    assert.fail("database must not be queried without an owner");
  });
  const res = response();
  await listUserSessions({ user: { sid: CURRENT } }, res);
  assert.equal(res.statusCode, 401);
});

test("revoking one session is scoped to owner, active status and expiry", async t => {
  let captured;
  t.mock.method(Session, "hasRecentAuthentication", async () => true);
  t.mock.method(Session, "updateOne", async (filter, changes) => {
    captured = { filter, changes };
    return { matchedCount: 1 };
  });
  const res = response();
  await revokeUserSession(request({ params: { sessionId: OTHER } }), res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true, revoked: true });
  assert.equal(captured.filter._id, OTHER);
  assert.equal(captured.filter.userId, OWNER);
  assert.equal(captured.filter.revoked, false);
  assert.ok(captured.filter.expiresAt.$gt instanceof Date);
  assert.deepEqual(captured.changes, { $set: { revoked: true } });
});

test("revoking current session through the device list is rejected; logout owns that action", async t => {
  t.mock.method(Session, "updateOne", async () => {
    assert.fail("current session must not be revoked through this route");
  });
  const res = response();
  await revokeUserSession(request({ params: { sessionId: CURRENT.toUpperCase() } }), res);
  assert.equal(res.statusCode, 409);
  assert.match(res.body.error, /logout/i);
});

test("invalid and foreign/nonexistent session IDs do not reveal ownership", async t => {
  t.mock.method(Session, "hasRecentAuthentication", async () => true);
  t.mock.method(Session, "updateOne", async () => ({ matchedCount: 0 }));
  const invalid = response();
  await revokeUserSession(request({ params: { sessionId: "not-a-uuid" } }), invalid);
  assert.equal(invalid.statusCode, 400);
  const missing = response();
  await revokeUserSession(request({ params: { sessionId: OTHER } }), missing);
  assert.equal(missing.statusCode, 404);
  assert.deepEqual(missing.body, { error: "Active session not found" });
});


test("session revocation requires a fresh OTP-created session and refresh cannot extend it", async t => {
  t.mock.method(Session, "hasRecentAuthentication", async () => false);
  t.mock.method(Session, "updateOne", async () => {
    assert.fail("no session may be changed without recent authentication");
  });
  const res = response();
  await revokeUserSession(request({ params: { sessionId: OTHER } }), res);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.code, "REAUTHENTICATION_REQUIRED");
});

test("revoke other sessions preserves the current authenticated session", async t => {
  let args;
  t.mock.method(Session, "hasRecentAuthentication", async (owner, sid) => owner === OWNER && sid === CURRENT);
  t.mock.method(Session, "revokeOtherSessions", async (...values) => {
    args = values;
    return 3;
  });
  const res = response();
  await revokeOtherUserSessions(request(), res);
  assert.deepEqual(args, [OWNER, CURRENT]);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true, revokedCount: 3 });
});

test("PostgreSQL session operations are parameterized and preserve the current device", async t => {
  let query;
  t.mock.method(db, "query", async (sql, values) => {
    query = { sql, values };
    if (/SELECT 1/i.test(sql)) return { rowCount: 1, rows: [{ "?column?": 1 }] };
    if (/^\s*SELECT/i.test(sql)) return { rows: [{ _id: OTHER }] };
    return { rowCount: 2 };
  });

  const rows = await Session.listActiveForUser(OWNER);
  assert.deepEqual(rows, [{ _id: OTHER }]);
  assert.deepEqual(query.values, [OWNER]);
  assert.match(query.sql, /"userId" = \$1/);
  assert.match(query.sql, /revoked = false/);
  assert.match(query.sql, /"expiresAt" > now\(\)/);
  assert.match(query.sql, /ORDER BY "lastActivity" DESC/);
  assert.match(query.sql, /LIMIT 50/);
  assert.doesNotMatch(query.sql, /refreshHash|\bip\b/);

  assert.equal(await Session.hasRecentAuthentication(OWNER, CURRENT), true);
  assert.deepEqual(query.values, [CURRENT, OWNER]);
  assert.match(query.sql, /"createdAt" > now\(\) - interval '10 minutes'/);

  const count = await Session.revokeOtherSessions(OWNER, CURRENT);
  assert.equal(count, 2);
  assert.deepEqual(query.values, [OWNER, CURRENT]);
  assert.match(query.sql, /UPDATE takatak_backend\.sessions/);
  assert.match(query.sql, /_id <> \$2::uuid/);
  assert.match(query.sql, /SET revoked = true/);
});
