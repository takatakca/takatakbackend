"use strict";
const fs = require("node:fs");
const path = require("node:path");

// RS256 signing keys come from the host's secret store, not from Git.
// JWT_PRIVATE_KEY / JWT_PUBLIC_KEY hold the PEM itself and take precedence.
// PRIVATE_KEY_PATH / PUBLIC_KEY_PATH stay supported for hosts that mount a file.
const BUNDLED_PUBLIC_KEY = path.join(__dirname, "..", "keys", "public.pem");

// Hosting dashboards often store multi-line values with literal "\n" or as
// one base64 line. Accept both, plus a plain PEM. Never echo the value.
function decodePem(value, name) {
  const raw = String(value).trim();
  if (raw.includes("-----BEGIN ")) return raw.replace(/\\n/g, "\n") + "\n";
  if (/^[A-Za-z0-9+/=\s]+$/.test(raw)) {
    const decoded = Buffer.from(raw.replace(/\s+/g, ""), "base64").toString("utf8").trim();
    if (decoded.includes("-----BEGIN ")) return decoded + "\n";
  }
  throw new Error(name + " must contain a PEM key (plain, \\n-escaped or base64)");
}

function hasValue(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function loadPrivateKey(env = process.env) {
  if (hasValue(env.JWT_PRIVATE_KEY)) return decodePem(env.JWT_PRIVATE_KEY, "JWT_PRIVATE_KEY");
  if (hasValue(env.PRIVATE_KEY_PATH)) return fs.readFileSync(env.PRIVATE_KEY_PATH, "utf8");
  throw new Error("JWT_PRIVATE_KEY (or PRIVATE_KEY_PATH) is not configured");
}

function loadPublicKey(env = process.env) {
  if (hasValue(env.JWT_PUBLIC_KEY)) return decodePem(env.JWT_PUBLIC_KEY, "JWT_PUBLIC_KEY");
  // The bundled public key is kept as the last fallback so an unidentified
  // live deployment keeps verifying existing tokens until rotation (#2).
  return fs.readFileSync(hasValue(env.PUBLIC_KEY_PATH) ? env.PUBLIC_KEY_PATH : BUNDLED_PUBLIC_KEY, "utf8");
}

module.exports = { loadPrivateKey, loadPublicKey, decodePem };
