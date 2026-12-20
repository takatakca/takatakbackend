"use strict";
// Read-only preflight for the customer archive, run BEFORE `npm run import:archive`.
// It opens only the two local NDJSON files: no database, no provider, no network.
// The report holds counts and line numbers only: never emails, phones or names.
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { createInterface } = require("node:readline");
const { normalizePhone } = require("../utils/phoneUtils");
const { revive } = require("./import-archive");

const MAX_LINES_LISTED = 20;
const SESSION_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The reviver converts Extended JSON dates to ISO strings. Require an explicit
// timezone and a real calendar date instead of silently guessing local time.
function validTimestamp(value) {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,6})?(Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const [, year, month, day, zone] = match;
  const y = Number(year), m = Number(month), d = Number(day);
  if (!y || m < 1 || m > 12 || /^[+-]14:(?!00)/.test(zone)) return false;
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return d >= 1 && d <= days[m - 1];
}

// Validate the raw Extended JSON date before the shared reviver can normalize
// an impossible calendar date or interpret a timezone-less date locally.
function sessionRevive(key, value) {
  if (["expiresAt", "createdAt", "lastActivity"].includes(key) && value &&
      typeof value === "object" && Object.keys(value).length === 1 && Object.hasOwn(value, "$date")) {
    const raw = value.$date;
    const integerEpoch = typeof raw === "number" || (typeof raw === "string" && /^-?\d+$/.test(raw));
    if (integerEpoch ? !Number.isSafeInteger(Number(raw)) : !validTimestamp(raw)) {
      throw new Error("Invalid session archive date");
    }
  }
  return revive(key, value);
}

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

async function* ndjson(filename, reviver = revive) {
  const input = fs.createReadStream(filename);
  const lines = createInterface({ input, crlfDelay: Infinity });
  try {
    let number = 0;
    for await (const line of lines) {
      number++;
      if (!line.trim()) continue;
      try { yield { number, line, row: JSON.parse(line, reviver) }; }
      catch { yield { number, line, row: null }; }
    }
  } finally { lines.close(); input.destroy(); }
}

async function checkArchive(usersFile, sessionsFile, options = {}) {
  if (!usersFile || !sessionsFile) throw new Error("Supply users.ndjson and sessions.ndjson");
  const digest = createHash("sha256");
  const issues = {};
  const note = (kind, line) => {
    const entry = issues[kind] || (issues[kind] = { count: 0, lines: [] });
    entry.count++;
    if (entry.lines.length < MAX_LINES_LISTED) entry.lines.push(line);
  };
  const ids = new Set(), emails = new Map(), phones = new Map(), zeroPrefixed = [];
  let users = 0, verified = 0, withReversiblePassword = 0;

  digest.update("users\n");
  for await (const { number, line, row } of ndjson(usersFile)) {
    digest.update(line + "\n");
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
    if (reason) {
      note("phone_" + reason, number);
      if (reason === "national_0_prefixed") zeroPrefixed.push(String(row.phone).replace(/\D/g, ""));
    }
    else if (phones.has(phone)) note("duplicate_phone_after_normalisation", number);
    else phones.set(phone, number);
  }

  let sessions = 0;
  const sessionIds = new Set();
  digest.update("sessions\n");
  for await (const { number, line, row } of ndjson(sessionsFile, sessionRevive)) {
    digest.update(line + "\n");
    sessions++;
    if (!row || typeof row !== "object") { note("unparseable_session_line", number); continue; }
    if (row._id == null || row._id === "") note("session_missing_id", number);
    else if (typeof row._id !== "string" || !SESSION_UUID.test(row._id)) note("session_invalid_id", number);
    else {
      // PostgreSQL UUID equality is case-insensitive. Never remap an archive ID.
      const id = row._id.toLowerCase();
      if (sessionIds.has(id)) note("session_duplicate_id", number);
      else sessionIds.add(id);
    }
    if (typeof row.userId !== "string" || !ids.has(row.userId)) note("session_without_owner", number);
    if (typeof row.refreshHash !== "string" || !row.refreshHash.trim()) note("session_invalid_refresh_hash", number);
    if (!validTimestamp(row.expiresAt)) note("session_invalid_expires_at", number);
    // The target schema supplies defaults only when these fields are absent.
    if (Object.hasOwn(row, "createdAt") && !validTimestamp(row.createdAt)) note("session_invalid_created_at", number);
    if (Object.hasOwn(row, "lastActivity") && !validTimestamp(row.lastActivity)) note("session_invalid_last_activity", number);
  }

  // Information only, never used by the import: what the proposed 0 -> +234 rule WOULD do.
  // The rule stays disabled until the owner confirms the clients are Nigerian numbers.
  const candidates = new Map();
  let shapeInvalid = 0;
  for (const digits of zeroPrefixed) {
    if (!/^0[789]\d{9}$/.test(digits)) { shapeInvalid++; continue; }
    const e164 = "+234" + digits.slice(1);
    candidates.set(e164, (candidates.get(e164) || 0) + 1);
  }
  let collidingWithExisting = 0, collidingAmongThemselves = 0;
  for (const [e164, n] of candidates) {
    if (phones.has(e164)) collidingWithExisting += n;
    else if (n > 1) collidingAmongThemselves += n;
  }
  const nigerianRuleSimulation = {
    zeroPrefixedNumbers: zeroPrefixed.length,
    wouldBecomeValid234: zeroPrefixed.length - shapeInvalid - collidingWithExisting - collidingAmongThemselves,
    stillInvalidAfterRule: shapeInvalid,
    wouldCollide: collidingWithExisting + collidingAmongThemselves,
    applied: false,
  };

  const blocking = Object.keys(issues).length > 0;
  const report = {
    users, verifiedUsers: verified, sessions,
    usersWithReversiblePassword: withReversiblePassword,
    nigerianRuleSimulation,
    issues, importWouldSucceed: users > 0 && !blocking,
    nextAction: blocking
      ? "Do not import. Owner decides each issue category (see docs/FINALIZATION.md, TK-BE-007), then correct the archive copy and re-run."
      : "No blocking issue found by this preflight. Reconcile original counts and rehearse an isolated restore before any authorized import.",
  };
  // Internal only: the importer compares this digest with the bytes it stages.
  // Never include a digest of customer data in the ordinary CLI report.
  if (options.includeDigest === true) report.archiveDigest = digest.digest("hex");
  return report;
}

if (require.main === module) checkArchive(...process.argv.slice(2)).then(report => {
  console.log(JSON.stringify(report, null, 2));
  if (!report.importWouldSucceed) process.exitCode = 2;
}).catch(() => { console.error("Archive check failed: supply readable users and sessions NDJSON files"); process.exitCode = 1; });
module.exports = { checkArchive, classifyPhone };
