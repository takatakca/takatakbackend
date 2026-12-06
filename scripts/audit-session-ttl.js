"use strict";
require("dotenv").config();
const db = require("../config/connectDb");

// A familiar index name does not establish that it indexes expiresAt. Verify\n// a valid, ready, plain btree on exactly the actual expiry column.\nasync function auditSessions() {
  const { rows: [report] } = await db.query(`
    SELECT count(*)::integer AS total, count(*) FILTER (WHERE "expiresAt" <= now())::integer AS expired,
      EXISTS (
        SELECT 1
        FROM pg_index AS index_info
        JOIN pg_class AS index_relation ON index_relation.oid = index_info.indexrelid
        JOIN pg_am AS index_method ON index_method.oid = index_relation.relam
        WHERE index_info.indrelid = 'takatak_backend.sessions'::regclass
          AND index_info.indisvalid AND index_info.indisready
          AND index_info.indnkeyatts = 1 AND index_info.indnatts = 1
          AND index_info.indexprs IS NULL AND index_info.indpred IS NULL
          AND index_method.amname = 'btree'
          AND EXISTS (
            SELECT 1 FROM pg_attribute AS column_info
            WHERE column_info.attrelid = index_info.indrelid
              AND column_info.attnum = index_info.indkey[0]
              AND column_info.attname = 'expiresAt'
          )
      ) AS "expiryIndex"
    FROM takatak_backend.sessions`);
  return { ...report, healthy: report.expiryIndex };
}
if (require.main === module) auditSessions().then(report => {
  console.log(JSON.stringify(report));
  if (!report.healthy) process.exitCode = 2;
}).catch(() => { console.error("Session audit unavailable"); process.exitCode = 1; }).finally(db.close);
module.exports = { auditSessions };
