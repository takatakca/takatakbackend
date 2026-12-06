"use strict";
require("dotenv").config();
const db = require("../config/connectDb");

async function auditPhones() {
  const { rows: [report] } = await db.query(`
    SELECT count(*)::integer AS "totalAccounts", count(DISTINCT phone)::integer AS "distinctPhoneValues",
      count(*) FILTER (WHERE phone IS NULL OR phone !~ '^[+][1-9][0-9]{1,14}$')::integer AS "invalidPhoneAccounts",
      EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'takatak_backend.users'::regclass
        AND contype = 'u' AND conkey = ARRAY[(SELECT attnum FROM pg_attribute
          WHERE attrelid = 'takatak_backend.users'::regclass AND attname = 'phone')]) AS "phoneUniqueConstraint"
    FROM takatak_backend.users`);
  return { ...report, healthy: report.invalidPhoneAccounts === 0 && report.phoneUniqueConstraint &&
    report.totalAccounts === report.distinctPhoneValues };
}
if (require.main === module) auditPhones().then(report => {
  console.log(JSON.stringify(report));
  if (!report.healthy) process.exitCode = 2;
}).catch(() => { console.error("Phone audit unavailable"); process.exitCode = 1; }).finally(db.close);
module.exports = { auditPhones };
