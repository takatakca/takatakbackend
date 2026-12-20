"use strict";

const fs = require("node:fs");
const path = require("node:path");

const REVISION_PATTERN = /^[0-9a-f]{40}$/i;

function readBuildRevision(root = path.resolve(__dirname, "..")) {
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, ".build", "release.json"), "utf8"));
    if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return null;
    if (Object.keys(manifest).length !== 1 || typeof manifest.revision !== "string") return null;
    if (!REVISION_PATTERN.test(manifest.revision)) return null;
    return manifest.revision.toLowerCase();
  } catch {
    return null;
  }
}

// The immutable image manifest is authoritative. Production never falls back
// to mutable runtime variables when the manifest is missing or malformed.
function getReleaseRevision(env = process.env, root = path.resolve(__dirname, "..")) {
  const builtRevision = readBuildRevision(root);
  if (builtRevision) return builtRevision;
  if (env.NODE_ENV === "production") return null;

  const candidates = [env.RELEASE_SHA, env.SOURCE_COMMIT, env.RENDER_GIT_COMMIT, env.GIT_COMMIT_SHA];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && REVISION_PATTERN.test(candidate)) {
      return candidate.toLowerCase();
    }
  }
  return null;
}

module.exports = { getReleaseRevision, readBuildRevision };
