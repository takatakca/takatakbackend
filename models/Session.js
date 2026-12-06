"use strict";
const db = require("../config/connectDb");
const repository = require("./relational");
module.exports = repository("takatak_backend.sessions", ["_id","userId","refreshHash","createdAt","lastActivity",
  "expiresAt","revoked","deviceInfo","ip"]);

// Reads enforce expiry immediately. Each worker can reclaim a bounded batch.
// Return only unexpired, non-revoked sessions owned by this authenticated user.
// IP addresses and refresh hashes are intentionally never exposed by this API.
module.exports.listActiveForUser = async userId => {
  if (typeof userId !== "string" || !userId) throw new TypeError("Invalid session owner");
  const { rows } = await db.query(`
    SELECT _id, "createdAt", "lastActivity", "expiresAt", "deviceInfo"
    FROM takatak_backend.sessions
    WHERE "userId" = $1 AND revoked = false AND "expiresAt" > now()
    ORDER BY "lastActivity" DESC
    LIMIT 50
  `, [userId]);
  return rows;
};

// Require a fresh OTP-created session before sensitive device revocation.
// Refreshing a token does not update createdAt, so refresh cannot extend this window.
module.exports.hasRecentAuthentication = async (userId, sessionId) => {
  if (typeof userId !== "string" || !userId ||
      typeof sessionId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sessionId)) {
    throw new TypeError("Invalid session owner or identifier");
  }
  const result = await db.query(`
    SELECT 1
    FROM takatak_backend.sessions
    WHERE _id = $1::uuid AND "userId" = $2
      AND revoked = false AND "expiresAt" > now()
      AND "createdAt" > now() - interval '10 minutes'
    LIMIT 1
  `, [sessionId, userId]);
  return result.rowCount === 1;
};

// Revoke every other active session without touching the caller's current session.
module.exports.revokeOtherSessions = async (userId, currentSessionId) => {
  if (typeof userId !== "string" || !userId ||
      typeof currentSessionId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(currentSessionId)) {
    throw new TypeError("Invalid session owner or current session");
  }
  const result = await db.query(`
    UPDATE takatak_backend.sessions
    SET revoked = true
    WHERE "userId" = $1 AND _id <> $2::uuid
      AND revoked = false AND "expiresAt" > now()
  `, [userId, currentSessionId]);
  return result.rowCount;
};

module.exports.purgeExpired = () => db.query(`
  DELETE FROM takatak_backend.sessions WHERE _id IN (
    SELECT _id FROM takatak_backend.sessions WHERE "expiresAt" <= now()
    ORDER BY "expiresAt" LIMIT 1000 FOR UPDATE SKIP LOCKED)`);
