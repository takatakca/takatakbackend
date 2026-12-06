"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { decodePem } = require("../utils/signingKeys");

// Production-only offline preflight: validates configuration without printing
// secret values or contacting customers, PostgreSQL, Twilio or Upmind.
function inspectReleaseEnvironment(env = process.env, root = path.resolve(__dirname, "..")) {
  const errors = [];
  const present = name => Boolean(env[name] && String(env[name]).trim());
  const needed = ["DATABASE_URL", "JWT_KEY_ID", "ISSUER", "CORS_ORIGINS"];
  for (const name of needed) {
    if (!present(name)) errors.push(name + " is missing");
  }
  // Keys may be supplied inline (preferred: host secret store) or as mounted files.
  // Production must not silently fall back to the bundled public key.
  if (!present("JWT_PRIVATE_KEY") && !present("PRIVATE_KEY_PATH")) {
    errors.push("JWT_PRIVATE_KEY (or PRIVATE_KEY_PATH) is missing");
  }
  if (!present("JWT_PUBLIC_KEY") && !present("PUBLIC_KEY_PATH")) {
    errors.push("JWT_PUBLIC_KEY (or PUBLIC_KEY_PATH) is missing");
  }
  if (env.NODE_ENV !== "production") errors.push("NODE_ENV must be production");
  if (env.JWT_KEY_ID === "takatak-key") {
    errors.push("JWT_KEY_ID still uses the known legacy signing key identifier");
  }
  if (env.DATABASE_URL && !/^postgres(?:ql)?:\/\//.test(env.DATABASE_URL)) {
    errors.push("DATABASE_URL must be a PostgreSQL URI");
  }
  if (env.ISSUER) {
    try {
      const issuer = new URL(env.ISSUER);
      if (issuer.protocol !== "https:" || !issuer.hostname) errors.push("ISSUER must be HTTPS");
    } catch {
      errors.push("ISSUER must be a valid URL");
    }
  }
  if (env.CORS_ORIGINS) {
    const origins = env.CORS_ORIGINS.split(",").map(s => s.trim());
    for (const origin of origins) {
      try {
        const parsed = new URL(origin);
        if (parsed.protocol !== "https:" || parsed.origin !== origin) {
          errors.push("CORS_ORIGINS must contain exact HTTPS origins without paths");
          break;
        }
      } catch {
        errors.push("CORS_ORIGINS has an invalid origin");
        break;
      }
    }
  }

  const privatePath = !present("JWT_PRIVATE_KEY") && present("PRIVATE_KEY_PATH")
    ? path.resolve(root, env.PRIVATE_KEY_PATH) : null;
  const publicPath = !present("JWT_PUBLIC_KEY") && present("PUBLIC_KEY_PATH")
    ? path.resolve(root, env.PUBLIC_KEY_PATH) : null;
  const bundledPrivate = path.resolve(root, "keys/private.pem");
  const bundledPublic = path.resolve(root, "keys/public.pem");
  if (privatePath && privatePath === bundledPrivate) {
    errors.push("PRIVATE_KEY_PATH references the publicly committed legacy private key");
  }

  const readKey = (inline, file) => present(inline) ? decodePem(env[inline], inline) : fs.readFileSync(file);
  const hasPrivate = present("JWT_PRIVATE_KEY") || privatePath;
  const hasPublic = present("JWT_PUBLIC_KEY") || publicPath;
  if (hasPrivate && hasPublic) {
    try {
      const privateKey = crypto.createPrivateKey(readKey("JWT_PRIVATE_KEY", privatePath));
      const publicKey = crypto.createPublicKey(readKey("JWT_PUBLIC_KEY", publicPath));
      if (privateKey.asymmetricKeyType !== "rsa" || (privateKey.asymmetricKeyDetails?.modulusLength || 0) < 2048) {
        errors.push("Private key must be RSA with at least 2048 bits");
      }
      const derived = crypto.createPublicKey(privateKey).export({ format: "der", type: "spki" });
      const provided = publicKey.export({ format: "der", type: "spki" });
      if (!derived.equals(provided)) errors.push("Private and public signing keys do not match");

      if (fs.existsSync(bundledPublic)) {
        const exposed = crypto.createPublicKey(fs.readFileSync(bundledPublic))
          .export({ format: "der", type: "spki" });
        if (provided.equals(exposed) || derived.equals(exposed)) {
          errors.push("Configured signing key still matches the publicly exposed legacy key");
        }
      }
    } catch {
      errors.push("Signing keys cannot be read and parsed from the configured variables or paths");
    }
  }
  return { ok: errors.length === 0, errors };
}

if (require.main === module) {
  const result = inspectReleaseEnvironment();
  if (result.ok) {
    console.log("Release preflight passed (configuration only; no deployment or external API health verified).");
  } else {
    for (const error of result.errors) console.error("Preflight:", error);
    process.exitCode = 1;
  }
}
module.exports = { inspectReleaseEnvironment };
