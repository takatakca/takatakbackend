"use strict";
const db = require("../config/connectDb");
const repository = require("./relational");
const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function validCursorTimestamp(value) {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\.\d{6}Z$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= days[month - 1];
}

module.exports = repository("takatak_backend.sessions", ["_id","userId","refreshHash","createdAt","lastActivity",
  "expiresAt","revoked","deviceInfo","ip"]);

// Reads enforce expiry immediately. Keyset pagination keeps every active session
// reachable without exposing IP addresses or refresh hashes.
module.exports.listActiveForUser = async (userId, options = {}) => {
  if (typeof userId !== "string" || !userId) throw new TypeError("Invalid session owner");
  const limit = options.limit === undefined ? 50 : options.limit;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new TypeError("Invalid session page size");
  const cursor = options.cursor ?? null;
  if (cursor !== null && (
    typeof cursor !== "object" ||
    typeof cursor.lastActivity !== "string" ||
    !validCursorTimestamp(cursor.lastActivity) ||
    typeof cursor.id !== "string" || !SESSION_ID.test(cursor.id)
  )) throw new TypeError("Invalid session cursor");

  const { rows } = await db.query(`
    SELECT _id, "createdAt", "lastActivity", "expiresAt", "deviceInfo",
      to_char("lastActivity" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "_cursorLastActivity"
    FROM takatak_backend.sessions
    WHERE "userId" = $1 AND revoked = false AND "expiresAt" > now()
      AND ($2::timestamptz IS NULL OR ("lastActivity", _id) < ($2::timestamptz, $3::uuid))
    ORDER BY "lastActivity" DESC, _id DESC
    LIMIT $4
  `, [userId, cursor?.lastActivity ?? null, cursor?.id ?? null, limit + 1]);
  return rows;
};

// Require a fresh OTP-created session before sensitive device revocation.
// Refreshing a token does not update createdAt, so refresh cannot extend this window.
module.exports.hasRecentAuthentication = async (userId, sessionId) => {
  if (typeof userId !== "string" || !userId ||
      typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) {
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
      typeof currentSessionId !== "string" || !SESSION_ID.test(currentSessionId)) {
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
