"use strict";
const Session = require("../models/Session");

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_PAGE_SIZE = 50;
const MAX_CURSOR_LENGTH = 512;

function safeDeviceInfo(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 200);
}

function parsePageSize(value) {
  if (value === undefined) return DEFAULT_PAGE_SIZE;
  if (typeof value !== "string" || !/^\d{1,2}$/.test(value)) return null;
  const parsed = Number(value);
  return parsed >= 1 && parsed <= DEFAULT_PAGE_SIZE ? parsed : null;
}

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

function decodeCursor(value) {
  if (value === undefined) return null;
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_CURSOR_LENGTH ||
      !/^[A-Za-z0-9_-]+$/.test(value)) return undefined;
  try {
    const decoded = Buffer.from(value, "base64url").toString("utf8");
    if (Buffer.from(decoded, "utf8").toString("base64url") !== value) return undefined;
    const parsed = JSON.parse(decoded);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
        Object.keys(parsed).sort().join(",") !== "id,lastActivity" ||
        typeof parsed.id !== "string" || !SESSION_ID.test(parsed.id) ||
        !validCursorTimestamp(parsed.lastActivity)) return undefined;
    return { id: parsed.id, lastActivity: parsed.lastActivity };
  } catch {
    return undefined;
  }
}

function encodeCursor(row) {
  return Buffer.from(JSON.stringify({
    id: String(row._id),
    lastActivity: row._cursorLastActivity,
  }), "utf8").toString("base64url");
}

function requireOwner(req, res) {
  if (typeof req.user?.id !== "string" || !req.user.id ||
      typeof req.user?.sid !== "string" || !SESSION_ID.test(req.user.sid)) {
    res.set("Cache-Control", "private, no-store");
    res.status(401).json({ error: "Authenticated session required" });
    return false;
  }
  res.set("Cache-Control", "private, no-store");
  return true;
}

async function listUserSessions(req, res) {
  if (!requireOwner(req, res)) return;
  const limit = parsePageSize(req.query?.limit);
  const cursor = decodeCursor(req.query?.cursor);
  if (limit === null || cursor === undefined) {
    return res.status(400).json({ error: "Invalid session page parameters" });
  }
  try {
    const rows = await Session.listActiveForUser(req.user.id, { limit, cursor });
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const sessions = page.map(row => ({
      id: row._id,
      createdAt: row.createdAt,
      lastActivity: row.lastActivity,
      expiresAt: row.expiresAt,
      deviceInfo: safeDeviceInfo(row.deviceInfo),
      current: String(row._id).toLowerCase() === req.user.sid.toLowerCase(),
    }));
    return res.json({
      sessions,
      hasMore,
      nextCursor: hasMore ? encodeCursor(page[page.length - 1]) : null,
    });
  } catch (error) {
    console.error("Session inventory unavailable:", error.message);
    return res.status(503).json({ error: "Session inventory unavailable" });
  }
}

async function revokeUserSession(req, res) {
  if (!requireOwner(req, res)) return;
  const sessionId = req.params?.sessionId;
  if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) {
    return res.status(400).json({ error: "Invalid session identifier" });
  }
  if (sessionId.toLowerCase() === req.user.sid.toLowerCase()) {
    return res.status(409).json({ error: "Use logout to end the current session" });
  }
  try {
    if (!await Session.hasRecentAuthentication(req.user.id, req.user.sid)) {
      return res.status(403).json({ error: "Recent authentication required", code: "REAUTHENTICATION_REQUIRED" });
    }
    const result = await Session.updateOne({
      _id: sessionId,
      userId: req.user.id,
      revoked: false,
      expiresAt: { $gt: new Date() },
    }, { $set: { revoked: true } });
    if (!result.matchedCount) return res.status(404).json({ error: "Active session not found" });
    return res.json({ ok: true, revoked: true });
  } catch (error) {
    console.error("Session revocation unavailable:", error.message);
    return res.status(503).json({ error: "Session revocation unavailable" });
  }
}

async function revokeOtherUserSessions(req, res) {
  if (!requireOwner(req, res)) return;
  try {
    if (!await Session.hasRecentAuthentication(req.user.id, req.user.sid)) {
      return res.status(403).json({ error: "Recent authentication required", code: "REAUTHENTICATION_REQUIRED" });
    }
    const revokedCount = await Session.revokeOtherSessions(req.user.id, req.user.sid);
    return res.json({ ok: true, revokedCount });
  } catch (error) {
    console.error("Other session revocation unavailable:", error.message);
    return res.status(503).json({ error: "Session revocation unavailable" });
  }
}

module.exports = { listUserSessions, revokeUserSession, revokeOtherUserSessions, decodeCursor, encodeCursor, parsePageSize };
