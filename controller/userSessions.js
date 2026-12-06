"use strict";
const Session = require("../models/Session");

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeDeviceInfo(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 200);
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
  try {
    const rows = await Session.listActiveForUser(req.user.id);
    const sessions = rows.map(row => ({
      id: row._id,
      createdAt: row.createdAt,
      lastActivity: row.lastActivity,
      expiresAt: row.expiresAt,
      deviceInfo: safeDeviceInfo(row.deviceInfo),
      current: String(row._id).toLowerCase() === req.user.sid.toLowerCase(),
    }));
    return res.json({ sessions });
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

module.exports = { listUserSessions, revokeUserSession, revokeOtherUserSessions };
