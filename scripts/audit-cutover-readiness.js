"use strict";
require("dotenv").config();
const db = require("../config/connectDb");

// This check performs one SELECT only. It does not initialize a schema,
// import archives, read individual accounts or contact external providers.
// Counts are evidence of presence, NOT proof that every historical account
// has been reconciled against the operator's original source archive.
async function auditCutover(query = db.query) {
  const { rows } = await query(`
    SELECT
      (SELECT max(version) FROM takatak_backend.schema_version) AS "schemaVersion",
      (SELECT count(*)::text FROM takatak_backend.users) AS "users",
      (SELECT count(*)::text FROM takatak_backend.sessions) AS "sessions",
      (SELECT count(*)::text FROM takatak_backend.archive_import) AS "importReceipts",
      (SELECT count(*)::text FROM takatak_backend.users WHERE "isVerified") AS "verifiedUsers"
  `);
  if (!Array.isArray(rows) || rows.length !== 1) {
    throw new Error("PostgreSQL cutover audit returned an invalid result");
  }
  const raw = rows[0];
  const numbers = ["users", "sessions", "importReceipts", "verifiedUsers"];
  const counts = {};
  for (const key of numbers) {
    const value = raw[key];
    if (!(typeof value === "string" && /^\\d+$/.test(value)) &&
        !(typeof value === "number" && Number.isSafeInteger(value))) {
      throw new Error("PostgreSQL cutover audit count is invalid");
    }
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 0) {
      throw new Error("PostgreSQL cutover audit count is out of range");
    }
    counts[key] = number;
  }
  if (!Number.isSafeInteger(raw.schemaVersion) ||
      raw.schemaVersion !== 1 ||
      counts.verifiedUsers > counts.users) {
    throw new Error("PostgreSQL cutover audit schema or counters are inconsistent");
  }
  const hasArchivedUsers = counts.users > 0 && counts.importReceipts > 0;
  return {
    schemaVersion: raw.schemaVersion,
    ...counts,
    readyForManualReconciliation: hasArchivedUsers,
    productionApproved: false,
    nextAction: !counts.users
      ? "No accounts in target: keep customer traffic closed and verify the authorized archive."
      : !counts.importReceipts
        ? "No recorded archive import: verify the source of existing accounts and do not assume historical customers were restored."
        : "Compare original archive counts and ownership with this database, verify JWT rotation and customer login before approving LIVE traffic.",
  };
}

if (require.main === module) {
  auditCutover().then(report => {
    console.log(JSON.stringify(report, null, 2));
    if (!report.readyForManualReconciliation) process.exitCode = 2;
  }).catch(() => {
    // Do not emit connection strings, account data, SQL or provider secrets.
    console.error("Read-only PostgreSQL cutover audit unavailable");
    process.exitCode = 1;
  }).finally(() => db.close().catch(() => {}));
}
module.exports = { auditCutover };
