"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { auditCutover } = require("../scripts/audit-cutover-readiness");

function queryWith(report) {
  let seen = 0;
  const query = async sql => {
    seen++;
    assert.match(sql.trim(), /^SELECT\b/);
    assert.ok(!/\b(?:INSERT|UPDATE|DELETE|TRUNCATE|CREATE|ALTER|DROP)\b/i.test(sql));
    assert.match(sql, /takatak_backend\.archive_import/);
    assert.match(sql, /takatak_backend\.users/);
    return { rows: [report] };
  };
  return { query, calls: () => seen };
}
function row({ users = "0", sessions = "0", importReceipts = "0", verifiedUsers = "0", schemaVersion = 1 } = {}) {
  return { schemaVersion, users, sessions, importReceipts, verifiedUsers };
}

test("empty target is not suitable for customer cutover", async () => {
  const mock = queryWith(row());
  const report = await auditCutover(mock.query);
  assert.equal(mock.calls(), 1);
  assert.equal(report.users, 0);
  assert.equal(report.importReceipts, 0);
  assert.equal(report.readyForManualReconciliation, false);
  assert.equal(report.productionApproved, false);
  assert.match(report.nextAction, /No accounts/);
});

test("existing accounts without an archive receipt never imply migrated customers", async () => {
  const report = await auditCutover(queryWith(row({
    users: "5", sessions: "2", verifiedUsers: "3",
  })).query);
  assert.equal(report.readyForManualReconciliation, false);
  assert.equal(report.users, 5);
  assert.match(report.nextAction, /No recorded archive import/);
});

test("a transactionally recorded archive only qualifies for manual reconciliation", async () => {
  const report = await auditCutover(queryWith(row({
    users: "100", sessions: "30", importReceipts: "1", verifiedUsers: "20",
  })).query);
  assert.deepEqual(report, {
    schemaVersion: 1, users: 100, sessions: 30, importReceipts: 1,
    verifiedUsers: 20, readyForManualReconciliation: true,
    productionApproved: false,
    nextAction: "Compare original archive counts and ownership with this database, verify JWT rotation and customer login before approving LIVE traffic.",
  });
  assert.equal(JSON.stringify(report).includes("507f1f"), false);
});

test("cutover audit rejects corrupt counters and unsupported schema", async () => {
  const invalid = [
    row({ schemaVersion: 2 }),
    row({ users: "1", verifiedUsers: "2" }),
    row({ users: "-1" }),
    row({ users: "not-a-number" }),
    row({ users: String(Number.MAX_SAFE_INTEGER + 1) }),
  ];
  for (const sample of invalid) {
    await assert.rejects(auditCutover(queryWith(sample).query));
  }
  await assert.rejects(auditCutover(async () => ({ rows: [] })));
  await assert.rejects(auditCutover(async () => ({ rows: [{ ...row() }, { ...row() }] })));
});
