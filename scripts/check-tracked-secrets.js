"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

// The legacy private key (issue #2) was removed from the tree on 2026-12-07
// after rotation to host-managed environment keys (owner approval 2026-12-07).
// Git history still holds the old key: it stays compromised forever and must
// never be trusted again. No private-key material may ever be committed.
const FORBIDDEN_TRACKED_PATH = "keys/private.pem";
const PRIVATE_HEADER = /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/;

// The host also accepts base64 PEM. Inspect just enough of each candidate
// to recognize the header, including wrapped base64 in deployment files.
function containsEncodedPrivateKey(text) {
  for (const match of text.matchAll(/[A-Za-z0-9+/_-]{16,}/g)) {
    const prefix = text.slice(match.index, match.index + 128);
    const header = Buffer.from(prefix, "base64").toString("utf8");
    if (PRIVATE_HEADER.test(header)) return true;
  }
  return false;
}

function inspectTrackedFile(filename, data) {
  const normalized = filename.replace(/\\/g, "/");
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(String(data));
  if (normalized === FORBIDDEN_TRACKED_PATH) {
    return ["Tracked private key path is forbidden"];
  }

  const base = path.posix.basename(normalized).toLowerCase();
  if ((base === ".env" || base.startsWith(".env.")) &&
      base !== ".env.example" && base !== ".env.sample") {
    return ["Tracked environment configuration is forbidden"];
  }
  if (/\.(?:p12|pfx)$/i.test(normalized)) {
    return ["Tracked binary private-key container is forbidden"];
  }

  // Most non-source assets contain NULs; do not decode large binary blobs.
  if (buffer.subarray(0, 4096).includes(0)) return [];
  const text = buffer.toString("utf8");
  const failures = [];
  if (PRIVATE_HEADER.test(text) || containsEncodedPrivateKey(text)) {
    failures.push("Private-key PEM material is forbidden");
  }
  if (/(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,}|sk_live_[A-Za-z0-9]{20,})/.test(text)) {
    failures.push("Likely live access token is forbidden");
  }
  return failures;
}

function scanTrackedFiles(root = path.resolve(__dirname, "..")) {
  const names = execFileSync("git", ["ls-files", "-z"], { cwd: root })
    .toString("utf8").split("\0").filter(Boolean);
  const findings = [];
  for (const name of names) {
    const data = fs.readFileSync(path.join(root, name));
    for (const error of inspectTrackedFile(name, data)) {
      findings.push({ path: name, reason: error });
    }
  }
  return { findings, inspectedCount: names.length };
}

if (require.main === module) {
  try {
    const result = scanTrackedFiles();
    for (const finding of result.findings) {
      console.error("Tracked secret check: " + finding.path + ": " + finding.reason);
    }
    if (result.findings.length) process.exitCode = 1;
    else console.log("Tracked-secret prevention check passed (" + result.inspectedCount + " files inspected).");
  } catch (error) {
    console.error("Tracked-secret prevention check failed:", error.message);
    process.exitCode = 1;
  }
}

module.exports = {
  inspectTrackedFile, scanTrackedFiles,
};
