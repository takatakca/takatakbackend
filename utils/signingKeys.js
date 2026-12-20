"use strict";
const fs = require("node:fs");
const path = require("node:path");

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

// Only the host's injected environment can supply the signing key.
function loadPrivateKey(env = process.env) {
  if (!hasValue(env.JWT_PRIVATE_KEY)) throw new Error("JWT_PRIVATE_KEY is not configured");
  return decodePem(env.JWT_PRIVATE_KEY, "JWT_PRIVATE_KEY");
}

function loadPublicKey(env = process.env, root = process.cwd()) {
  let pem;
  if (hasValue(env.JWT_PUBLIC_KEY)) {
    pem = decodePem(env.JWT_PUBLIC_KEY, "JWT_PUBLIC_KEY");
  } else if (hasValue(env.PUBLIC_KEY_PATH)) {
    try {
      pem = fs.readFileSync(path.resolve(root, env.PUBLIC_KEY_PATH), "utf8");
    } catch {
      throw new Error("Cannot read PUBLIC_KEY_PATH");
    }
  } else {
    throw new Error("JWT_PUBLIC_KEY (or PUBLIC_KEY_PATH) is not configured");
  }

  // JWKS imports SPKI. createPublicKey alone would also accept a private PEM.
  if (!pem.trim().startsWith("-----BEGIN PUBLIC KEY-----")) {
    throw new Error("Expected an SPKI public key");
  }
  return pem;
}

module.exports = { loadPrivateKey, loadPublicKey, decodePem };
