"use strict";
const db = require("../config/connectDb");
const repository = require("./relational");
module.exports = repository("takatak_backend.sessions", ["_id","userId","refreshHash","createdAt","lastActivity",
  "expiresAt","revoked","deviceInfo","ip"]);

// Reads enforce expiry immediately. Each worker can reclaim a bounded batch.
module.exports.purgeExpired = () => db.query(`
  DELETE FROM takatak_backend.sessions WHERE _id IN (
    SELECT _id FROM takatak_backend.sessions WHERE "expiresAt" <= now()
    ORDER BY "expiresAt" LIMIT 1000 FOR UPDATE SKIP LOCKED)`);
