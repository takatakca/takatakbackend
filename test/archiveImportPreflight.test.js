"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const db = require("../config/connectDb");
const User = require("../models/User");
const Session = require("../models/Session");
const { importArchive } = require("../scripts/import-archive");

function archive(t, expiresAt = { $date: "2026-01-02T10:00:00Z" }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "takatak-import-preflight-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const usersFile = path.join(dir, "users.ndjson");
  const sessionsFile = path.join(dir, "sessions.ndjson");
  const userId = "507f1f77bcf86cd799439011";
  fs.writeFileSync(usersFile, JSON.stringify({
    _id: { $oid: userId }, email: "archive@example.test", phone: "+15145550102", isVerified: true,
  }) + "\n");
  fs.writeFileSync(sessionsFile, JSON.stringify({
    _id: "00000000-0000-4000-8000-00000000000a",
    userId: { $oid: userId },
    refreshHash: "synthetic-refresh-hash",
    expiresAt,
  }) + "\n");
  return { usersFile, sessionsFile };
}

test("direct archive import rejects invalid dates before opening PostgreSQL", async t => {
  const { usersFile, sessionsFile } = archive(t, { $date: "2026-02-30T10:00:00Z" });
  const originalInitialize = db.initialize;
  let initializeCalls = 0;
  db.initialize = async () => { initializeCalls++; };
  t.after(() => { db.initialize = originalInitialize; });

  await assert.rejects(importArchive(usersFile, sessionsFile), error =>
    error.code === "ARCHIVE_PREFLIGHT_FAILED" && !error.message.includes("2026-02-30"));
  assert.equal(initializeCalls, 0);
});

test("direct archive import aborts if the archive changes after preflight", async t => {
  const { usersFile, sessionsFile } = archive(t);
  const originalInitialize = db.initialize;
  const originalGetPool = db.getPool;
  const originalUserCreate = User.create;
  const originalSessionCreate = Session.create;
  const queries = [];
  const client = {
    async query(sql) { queries.push(sql); return { rowCount: 0 }; },
    release() {},
  };

  db.initialize = async () => {
    const original = fs.readFileSync(sessionsFile, "utf8");
    fs.writeFileSync(sessionsFile, original.replace("\n", " \n"));
  };
  db.getPool = () => ({ connect: async () => client });
  User.create = async () => {};
  Session.create = async () => {};
  t.after(() => {
    db.initialize = originalInitialize;
    db.getPool = originalGetPool;
    User.create = originalUserCreate;
    Session.create = originalSessionCreate;
  });

  await assert.rejects(importArchive(usersFile, sessionsFile), error =>
    error.code === "ARCHIVE_CHANGED_AFTER_PREFLIGHT");
  assert.ok(queries.includes("ROLLBACK"));
  assert.ok(!queries.some(sql => /^INSERT INTO takatak_backend\./.test(sql)));
});
