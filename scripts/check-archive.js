"use strict";
// Read-only preflight for the customer archive, run BEFORE `npm run import:archive`.
// It opens only the two local NDJSON files: no database, no provider, no network.
// The report holds counts and line numbers only: never emails, phones or names.
const fs = require("node:fs");
const { createInterface } = require("node:readline");
const { normalizePhone } = require("../utils/phoneUtils");
const { revive } = require("./import-archive");

const MAX_LINES_LISTED = 20;

function classifyPhone(raw) {
  if (typeof raw !== "string" && typeof raw !== "number") return { reason: "missing" };
  try {
    return { phone: normalizePhone(raw) };
  } catch {
    const digits = String(raw).replace(/\D/g, "");
    if (!String(raw).trim().startsWith("+") && digits.startsWith("0")) return { reason: "national_0_prefixed" };
    return { reason: "invalid_other" };
  }
}

async function* ndjson(filename) {
  const input = fs.createReadStream(filename);
  const lines = createInterface({ input, crlfDelay: Infinity });
  try {
    let number = 0;
    for await (const line of lines) {
      number++;
      if (!line.trim()) continue;
      try { yield { number, row: JSON.parse(line, revive) }; }
      catch { yield { number, row: null }; }
    }
  } finally { lines.close(); input.destroy(); }
}

async function checkArchive(usersFile, sessionsFile) {
  if (!usersFile || !sessionsFile) throw new Error("Supply users.ndjson and sessions.ndjson");
  const issues = {};
  const note = (kind, line) => {
    const entry = issues[kind] || (issues[kind] = { count: 0, lines: [] });
    entry.count++;
    if (entry.lines.length < MAX_LINES_LISTED) entry.lines.push(line);
  };
  const ids = new Set(), emails = new Map(), phones = new Map();
  let users = 0, verified = 0, withReversiblePassword = 0;

  for await (const { number, row } of ndjson(usersFile)) {
    users++;
    if (!row || typeof row !== "object") { note("unparseable_user_line", number); continue; }
    if (typeof row._id !== "string" || !row._id) note("missing_id", number);
    else if (ids.has(row._id)) note("duplicate_id", number);
    else ids.add(row._id);
    if (row.isVerified) verified++;
    if (row.encryptedPassword) withReversiblePassword++;
    const email = typeof row.email === "string" ? row.email.trim().toLowerCase() : "";
    if (!email) note("missing_email", number);
    else if (emails.has(email)) note("duplicate_email", number);
    else emails.set(email, number);
    const { phone, reason } = classifyPhone(row.phone);
    if (reason) note("phone_" + reason, number);
    else if (phones.has(phone)) note("duplicate_phone_after_normalisation", number);
    else phones.set(phone, number);
  }

  let sessions = 0;
  for await (const { number, row } of ndjson(sessionsFile)) {
    sessions++;
    if (!row || typeof row !== "object") { note("unparseable_session_line", number); continue; }
    if (!ids.has(String(row.userId))) note("session_without_owner", number);
  }

  const blocking = Object.keys(issues).length > 0;
  return {
    users, verifiedUsers: verified, sessions,
    usersWithReversiblePassword: withReversiblePassword,
    issues, importWouldSucceed: users > 0 && !blocking,
    nextAction: blocking
      ? "Do not import. Owner decides each issue category (see docs/FINALIZATION.md, TK-BE-007), then correct the archive copy and re-run."
      : "No blocking archive issue found. Reconcile counts with the original source before importing.",
  };
}

if (require.main === module) checkArchive(...process.argv.slice(2)).then(report => {
  console.log(JSON.stringify(report, null, 2));
  if (!report.importWouldSucceed) process.exitCode = 2;
}).catch(() => { console.error("Archive check failed: supply readable users and sessions NDJSON files"); process.exitCode = 1; });
module.exports = { checkArchive, classifyPhone };
