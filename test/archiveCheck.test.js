"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { checkArchive, classifyPhone } = require("../scripts/check-archive");

function archive(t, users, sessions = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "takatak-archive-check-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (name, rows) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, rows.map(row => typeof row === "string" ? row : JSON.stringify(row)).join("\n") + "\n");
    return file;
  };
  return [write("users.ndjson", users), write("sessions.ndjson", sessions)];
}
const user = (n, extra = {}) => ({ _id: { $oid: String(n).padStart(24, "0") }, email: `user${n}@example.test`,
  phone: `+1514555${String(n).padStart(4, "0")}`, isVerified: true, ...extra });

const session = (extra = {}) => ({
  _id: "00000000-0000-4000-8000-00000000000a",
  userId: { $oid: "0".repeat(23) + "1" },
  refreshHash: "fixture-only-hash",
  createdAt: "2026-01-01T10:00:00Z",
  lastActivity: "2026-01-01T10:00:00Z",
  expiresAt: { $date: "2026-01-02T10:00:00Z" },
  ...extra,
});

test("the archive digest is available only to the importer, not ordinary reports", async t => {
  const [u, s] = archive(t, [user(1)], [session()]);
  const ordinary = await checkArchive(u, s);
  const internal = await checkArchive(u, s, { includeDigest: true });
  assert.equal(Object.hasOwn(ordinary, "archiveDigest"), false);
  assert.match(internal.archiveDigest, /^[a-f0-9]{64}$/);
  assert.equal(internal.archiveDigest, (await checkArchive(u, s, { includeDigest: true })).archiveDigest);
});

test("a clean archive passes and reports counts only", async t => {
  const [u, s] = archive(t, [user(1), user(2, { encryptedPassword: "x" })],
    [session()]);
  const report = await checkArchive(u, s);
  assert.equal(report.importWouldSucceed, true);
  assert.deepEqual([report.users, report.verifiedUsers, report.sessions, report.usersWithReversiblePassword], [2, 2, 1, 1]);
  assert.deepEqual(report.issues, {});
});

test("problems are grouped by kind with line numbers and never expose values", async t => {
  const [u, s] = archive(t, [
    user(1),
    user(2, { phone: "0803 555 1212" }),            // national, 0-prefixed
    user(3, { phone: "abc" }),                      // invalid
    user(4, { email: "USER1@example.test" }),       // duplicate email (case)
    user(5, { phone: "(514) 555-0001" }),           // same number as user 1
    "{not json",
  ], [session({ userId: "missing-owner" })]);
  const report = await checkArchive(u, s);
  assert.equal(report.importWouldSucceed, false);
  assert.deepEqual(report.issues.phone_national_0_prefixed, { count: 1, lines: [2] });
  assert.deepEqual(report.issues.phone_invalid_other, { count: 1, lines: [3] });
  assert.deepEqual(report.issues.duplicate_email, { count: 1, lines: [4] });
  assert.deepEqual(report.issues.duplicate_phone_after_normalisation, { count: 1, lines: [5] });
  assert.equal(report.issues.unparseable_user_line.count, 1);
  assert.equal(report.issues.session_without_owner.count, 1);
  const text = JSON.stringify(report);
  for (const secret of ["example.test", "555", "0803", "missing-owner"]) assert.ok(!text.includes(secret), secret);
});

test("phone classification separates national 0-prefixed numbers from garbage", () => {
  assert.equal(classifyPhone("5145550184").phone, "+15145550184");
  assert.equal(classifyPhone("08035551212").reason, "national_0_prefixed");
  assert.equal(classifyPhone("12345").reason, "invalid_other");
  assert.equal(classifyPhone(undefined).reason, "missing");
});

test("an empty user file cannot be reported as importable", async t => {
  const [u, s] = archive(t, []);
  assert.equal((await checkArchive(u, s)).importWouldSucceed, false);
});

test("the 0 -> +234 rule is only simulated, never applied, and never lists values", async t => {
  const [u, s] = archive(t, [
    user(1),
    user(2, { phone: "08035551212" }),               // would become +2348035551212
    user(3, { phone: "0803 555 1212" }),             // same number again: collides
    user(4, { phone: "0123456" }),                   // wrong shape for the rule
    user(5, { phone: "+2348055550000" }),            // already valid, collides with user 6 candidate
    user(6, { phone: "08055550000" }),
  ]);
  const report = await checkArchive(u, s);
  assert.deepEqual(report.nigerianRuleSimulation,
    { zeroPrefixedNumbers: 4, wouldBecomeValid234: 0, stillInvalidAfterRule: 1, wouldCollide: 3, applied: false });
  assert.equal(report.importWouldSucceed, false);
  assert.ok(!JSON.stringify(report).includes("2348035551212"));
});

test("archive refuses missing, malformed and case-insensitively duplicate session UUIDs", async t => {
  const [u, s] = archive(t, [user(1)], [
    session(), session({ _id: undefined }), session({ _id: "not-a-uuid" }),
    session({ _id: session()._id.toUpperCase() }),
  ]);
  const report = await checkArchive(u, s);
  assert.equal(report.importWouldSucceed, false);
  assert.deepEqual(report.issues.session_missing_id, { count: 1, lines: [2] });
  assert.deepEqual(report.issues.session_invalid_id, { count: 1, lines: [3] });
  assert.deepEqual(report.issues.session_duplicate_id, { count: 1, lines: [4] });
  assert.ok(!JSON.stringify(report).includes(session()._id));
});

test("archive requires a string owner and nonempty refresh hash, without reporting values", async t => {
  const [u, s] = archive(t, [user(1, { _id: "123" })], [
    session({ userId: 123, refreshHash: undefined }),
    session({ _id: "00000000-0000-4000-8000-00000000000b", userId: "123", refreshHash: "   " }),
  ]);
  const report = await checkArchive(u, s);
  assert.equal(report.importWouldSucceed, false);
  assert.deepEqual(report.issues.session_without_owner, { count: 1, lines: [1] });
  assert.deepEqual(report.issues.session_invalid_refresh_hash, { count: 2, lines: [1, 2] });
  assert.ok(!JSON.stringify(report).includes("fixture-only-hash"));
});

test("archive rejects missing expiry and invalid or ambiguous session dates", async t => {
  const [u, s] = archive(t, [user(1)], [
    session({ expiresAt: undefined }),
    session({ _id: "00000000-0000-4000-8000-00000000000b", expiresAt: "2026-02-30T10:00:00Z" }),
    session({ _id: "00000000-0000-4000-8000-00000000000c", createdAt: null, lastActivity: "2026-01-01T10:00:00" }),
    session({ _id: "00000000-0000-4000-8000-00000000000d", expiresAt: 1790000000000 }),
  ]);
  const report = await checkArchive(u, s);
  assert.equal(report.importWouldSucceed, false);
  assert.deepEqual(report.issues.session_invalid_expires_at, { count: 3, lines: [1, 2, 4] });
  assert.deepEqual(report.issues.session_invalid_created_at, { count: 1, lines: [3] });
  assert.deepEqual(report.issues.session_invalid_last_activity, { count: 1, lines: [3] });
  assert.ok(!JSON.stringify(report).includes("2026-02-30"));
});

test("archive accepts explicit offset, Extended JSON date and optional schema-default timestamps", async t => {
  const [u, s] = archive(t, [user(1)], [
    session({ createdAt: undefined, lastActivity: undefined, expiresAt: "2024-02-29T10:00:00.123456-05:00" }),
    session({ _id: "00000000-0000-4000-8000-00000000000b", expiresAt: { $date: { $numberLong: "1767261600000" } } }),
  ]);
  const report = await checkArchive(u, s);
  assert.equal(report.importWouldSucceed, true);
  assert.deepEqual(report.issues, {});
});

test("session date wrappers cannot silently normalize invalid calendar dates or guess a timezone", async t => {
  const [u, s] = archive(t, [user(1)], [
    session({ expiresAt: { $date: "2026-02-30T10:00:00Z" } }),
    session({ _id: "00000000-0000-4000-8000-00000000000b", expiresAt: { $date: "2026-01-02T10:00:00" } }),
    session({ _id: "00000000-0000-4000-8000-00000000000c", createdAt: { $date: 1767261600000.5 } }),
  ]);
  const report = await checkArchive(u, s);
  assert.equal(report.importWouldSucceed, false);
  assert.deepEqual(report.issues.unparseable_session_line, { count: 3, lines: [1, 2, 3] });
  assert.ok(!JSON.stringify(report).includes("2026-02-30"));
});
