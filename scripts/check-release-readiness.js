"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { postgresConfig } = require("../config/postgres");
const { loadPrivateKey, loadPublicKey } = require("../utils/signingKeys");
const { readBuildRevision } = require("../utils/releaseRevision");

const REVISION_PATTERN = /^[0-9a-f]{40}$/i;

function inspectBuildProvenance(env = process.env, root = path.resolve(__dirname, "..")) {
  const errors = [];
  const revision = readBuildRevision(root);
  if (!revision) errors.push("Build revision manifest is missing or invalid");

  const sourceCommit = typeof env.SOURCE_COMMIT === "string" ? env.SOURCE_COMMIT.trim() : "";
  if (!REVISION_PATTERN.test(sourceCommit)) {
    errors.push("SOURCE_COMMIT must be a full 40-character Git SHA");
  } else if (revision && sourceCommit.toLowerCase() !== revision) {
    errors.push("SOURCE_COMMIT does not match build revision manifest");
  }

  for (const name of ["RELEASE_SHA", "RENDER_GIT_COMMIT", "GIT_COMMIT_SHA"]) {
    const value = typeof env[name] === "string" ? env[name].trim() : "";
    if (!value) continue;
    if (!REVISION_PATTERN.test(value)) {
      errors.push(name + " must be a full 40-character Git SHA when set");
    } else if (revision && value.toLowerCase() !== revision) {
      errors.push(name + " does not match build revision manifest");
    }
  }

  return { ok: errors.length === 0, revision, errors };
}

// Production-only offline preflight: validates configuration without printing
// secret values or contacting customers, PostgreSQL, Twilio or Upmind.
function inspectReleaseEnvironment(env = process.env, root = path.resolve(__dirname, "..")) {
  const errors = [];
  const present = name => Boolean(env[name] && String(env[name]).trim());
  const needed = ["JWT_PRIVATE_KEY", "JWT_KEY_ID", "ISSUER", "CORS_ORIGINS"];
  for (const name of needed) {
    if (!present(name)) errors.push(name + " is missing");
  }
  if (!present("JWT_PUBLIC_KEY") && !present("PUBLIC_KEY_PATH")) {
    errors.push("JWT_PUBLIC_KEY (or PUBLIC_KEY_PATH) is missing");
  }
  if (env.NODE_ENV !== "production") errors.push("NODE_ENV must be production");
  if (env.JWT_KEY_ID === "takatak-key") {
    errors.push("JWT_KEY_ID still uses the known legacy signing key identifier");
  }
  errors.push(...inspectBuildProvenance(env, root).errors);
  try { postgresConfig(env); } catch (error) { errors.push(error.message); }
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

  if (present("JWT_PRIVATE_KEY") && (present("JWT_PUBLIC_KEY") || present("PUBLIC_KEY_PATH"))) {
    try {
      const privateKey = crypto.createPrivateKey(loadPrivateKey(env));
      const publicKey = crypto.createPublicKey(loadPublicKey(env, root));
      if (privateKey.asymmetricKeyType !== "rsa" || (privateKey.asymmetricKeyDetails?.modulusLength || 0) < 2048) {
        errors.push("Private key must be RSA with at least 2048 bits");
      }
      const derived = crypto.createPublicKey(privateKey).export({ format: "der", type: "spki" });
      const provided = publicKey.export({ format: "der", type: "spki" });
      if (!derived.equals(provided)) errors.push("Private and public signing keys do not match");

      // This public key is only a denylist entry. Fail closed if it is absent.
      const exposed = crypto.createPublicKey(fs.readFileSync(path.resolve(root, "keys/public.pem")))
        .export({ format: "der", type: "spki" });
      if (provided.equals(exposed) || derived.equals(exposed)) {
        errors.push("Configured signing key still matches the publicly exposed legacy key");
      }
    } catch {
      errors.push("Signing key pair or legacy public-key denylist could not be validated");
    }
  }
  return { ok: errors.length === 0, errors };
}

if (require.main === module) {
  const result = inspectReleaseEnvironment();
  if (result.ok) {
    console.log("Release preflight passed (configuration and build provenance only; no deployment or external API health verified).");
  } else {
    for (const error of result.errors) console.error("Preflight:", error);
    process.exitCode = 1;
  }
}
module.exports = { inspectBuildProvenance, inspectReleaseEnvironment };
