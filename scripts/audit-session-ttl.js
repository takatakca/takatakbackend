"use strict";
require("dotenv").config();
const db = require("../config/connectDb");

async function auditSessions() {
  const { rows: [report] } = await db.query(`
    SELECT count(*)::integer AS total, count(*) FILTER (WHERE "expiresAt" <= now())::integer AS expired,
      EXISTS (SELECT 1 FROM pg_index WHERE indexrelid = to_regclass('takatak_backend.sessions_expiry_idx')
        AND indisvalid AND indrelid = 'takatak_backend.sessions'::regclass) AS "expiryIndex"
    FROM takatak_backend.sessions`);
  return { ...report, healthy: report.expiryIndex };
}
if (require.main === module) auditSessions().then(report => {
  console.log(JSON.stringify(report));
  if (!report.healthy) process.exitCode = 2;
}).catch(() => { console.error("Session audit unavailable"); process.exitCode = 1; }).finally(db.close);
module.exports = { auditSessions };
