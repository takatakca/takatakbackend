"use strict";
const Session = require("../models/Session");
const User = require("../models/User");
const { getCredential } = require("../utils/requestCredentials");
const { signAccessToken, setSessionCookies, cookieOptions, REFRESH_MAX_AGE } = require("./authSession");
const { verifyTokenHash, randomToken, hashToken } = require("../utils/tokenHelpers");

async function refreshTokenHandler(req, res) {
  res.set("Cache-Control", "no-store");
  try {
    // Refresh must work even after the short-lived access JWT has expired.
    const sid = getCredential(req, "sid");
    const token = getCredential(req, "refresh_token");
    if (typeof sid !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sid) ||
        typeof token !== "string" || !token.trim() || token.length > 256) {
      return res.status(401).json({ error: "Invalid refresh credentials" });
    }

    const session = await Session.findById(sid);
    if (!session || session.revoked) {
      return res.status(401).json({ error: "Invalid session" });
    }

    const now = new Date();
    if (session.expiresAt <= now) {
      await Session.deleteOne({ _id: sid, expiresAt: { $lte: now } });
      res.clearCookie("sid", cookieOptions());
      res.clearCookie("refresh_token", cookieOptions());
      return res.status(401).json({ error: "Session expired" });
    }

    // Validate the opaque secret first, before inspecting the user record.
    // A guessed SID must not reveal whether its account exists or is verified.
    if (!(await verifyTokenHash(token, session.refreshHash))) {
      // Never let an incorrect token revoke someone else's session.
      return res.status(401).json({ error: "Invalid refresh credentials" });
    }

    // A valid refresh secret does not authorize a deleted or disabled account.
    const user = await User.findById(session.userId).select("isVerified role email");
    if (!user || !user.isVerified) {
      return res.status(401).json({ error: "User not active" });
    }

    // Sign before mutating the database. Invalid signing configuration must
    // not consume the user's existing valid refresh token.
    const accessToken = signAccessToken({ ...user, _id: session.userId }, session._id);
    const newRefreshToken = randomToken(48);
    const nextHash = hashToken(newRefreshToken);

    // Compare-and-swap prevents two requests from silently overwriting one another.
    const rotationTime = new Date();
    const rotated = await Session.findOneAndUpdate(
      { _id: sid, userId: session.userId, revoked: false, refreshHash: session.refreshHash, expiresAt: { $gt: rotationTime } },
      { $set: { refreshHash: nextHash, lastActivity: rotationTime, expiresAt: new Date(rotationTime.getTime() + REFRESH_MAX_AGE) } },
      { new: true }
    );
    if (!rotated) {
      return res.status(401).json({ error: "Session already rotated or expired" });
    }

    setSessionCookies(res, rotated._id, newRefreshToken);
    return res.json({ accessToken });
  } catch {
    console.error("Refresh failed");
    return res.status(500).json({ error: "Internal server error" });
  }
}

module.exports = { refreshTokenHandler };
