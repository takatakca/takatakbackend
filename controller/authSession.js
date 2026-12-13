"use strict";
const { v4: uuidv4 } = require("uuid");
const Session = require("../models/Session");
const { randomToken, hashToken } = require("../utils/tokenHelpers");
const jwt = require("jsonwebtoken");
const { loadPrivateKey } = require("../utils/signingKeys");

const configuredDays = Number.parseInt(process.env.REFRESH_TTL_DAYS || "30", 10);
const REFRESH_TTL_DAYS = Number.isInteger(configuredDays) && configuredDays > 0 ? configuredDays : 30;
const REFRESH_MAX_AGE = REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000;
const ACCESS_TTL = process.env.ACCESS_TTL || "1h";

// Both sign-in and refresh use the current database identity. Only the
// server-side account and session checks confer API access.
function signAccessToken(user, sid) {
  return jwt.sign(
    { sub: String(user._id), sid, role: user.role, email: user.email },
    loadPrivateKey(),
    {
      algorithm: "RS256", jwtid: uuidv4(), keyid: process.env.JWT_KEY_ID || "takatak-key",
      expiresIn: ACCESS_TTL, issuer: process.env.ISSUER || "https://takatak.ca",
    }
  );
}

function cookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" };
}

function setSessionCookies(res, sid, refreshToken) {
  const options = { ...cookieOptions(), maxAge: REFRESH_MAX_AGE };
  res.cookie("sid", sid, options);
  res.cookie("refresh_token", refreshToken, options);
  res.set("Cache-Control", "no-store");
}

async function createSessionAndSetCookies(user, req, res) {
  const sid = uuidv4();
  const refreshToken = randomToken(48);
  // Validate signing before storing a session.
  const accessToken = signAccessToken(user, sid);
  const now = new Date();
  await Session.create({
    _id: sid,
    userId: user._id,
    refreshHash: hashToken(refreshToken),
    createdAt: now,
    lastActivity: now,
    expiresAt: new Date(now.getTime() + REFRESH_MAX_AGE),
    deviceInfo: req.headers["user-agent"] || "",
    ip: req.ip || req.socket?.remoteAddress || "",
  });
  setSessionCookies(res, sid, refreshToken);
  return { accessToken, sid };
}

module.exports = { createSessionAndSetCookies, signAccessToken, setSessionCookies, cookieOptions, REFRESH_MAX_AGE };
