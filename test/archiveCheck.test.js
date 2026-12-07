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

test("a clean archive passes and reports counts only", async t => {
  const [u, s] = archive(t, [user(1), user(2, { encryptedPassword: "x" })],
    [{ _id: "s1", userId: { $oid: "0".repeat(23) + "1" } }]);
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
  ], [{ _id: "s9", userId: "missing-owner" }]);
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
