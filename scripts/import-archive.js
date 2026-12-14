"use strict";
require("dotenv").config();
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { createInterface } = require("node:readline");
const db = require("../config/connectDb");
const User = require("../models/User");
const Session = require("../models/Session");
const { normalizePhone } = require("../utils/phoneUtils");

function revive(_key, value) {
  if (!value || typeof value !== "object" || Object.keys(value).length !== 1) return value;
  if (Object.hasOwn(value, "$oid")) return value.$oid;
  if (Object.hasOwn(value, "$numberLong")) return String(value.$numberLong);
  if (Object.hasOwn(value, "$numberInt")) return Number(value.$numberInt);
  if (Object.hasOwn(value, "$date")) {
    const date = value.$date;
    return new Date(/^-?\d+$/.test(String(date)) ? Number(date) : date).toISOString();
  }
  return value;
}

// Takes existing local newline-delimited JSON files. Only the PostgreSQL target is opened.
// Import into temporary staging tables so validation or a conflict rolls back the entire archive.
async function importArchive(usersFile, sessionsFile) {
  if (!usersFile || !sessionsFile) throw new Error("Supply users.ndjson and sessions.ndjson");

  // Enforce the read-only preflight even when the importer is invoked directly.
  // Lazy loading avoids a top-level cycle: check-archive reuses this module's reviver.
  const { checkArchive } = require("./check-archive");
  const preflight = await checkArchive(usersFile, sessionsFile, { includeDigest: true });
  if (!preflight.importWouldSucceed) {
    const error = new Error("Archive preflight failed; no database import was attempted");
    error.code = "ARCHIVE_PREFLIGHT_FAILED";
    throw error;
  }

  await db.initialize();
  const client = await db.getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("LOCK TABLE takatak_backend.users, takatak_backend.sessions IN EXCLUSIVE MODE");
    const hash = createHash("sha256");
    let users = 0, sessions = 0;
    for (const [kind, filename] of [["users", usersFile], ["sessions", sessionsFile]]) {
      hash.update(kind + "\n");
      await client.query("CREATE TEMP TABLE stage_" + kind + " (LIKE takatak_backend." + kind +
        " INCLUDING DEFAULTS INCLUDING CONSTRAINTS) ON COMMIT DROP");
      const input = fs.createReadStream(filename);
      const lines = createInterface({ input, crlfDelay: Infinity });
      try {
        for await (const line of lines) {
          if (!line.trim()) continue;
          hash.update(line + "\n");
          const row = JSON.parse(line, revive);
          if (!row._id || typeof row._id !== "string") throw new Error("Missing archive ID");
          delete row.__v;
          if (kind === "users") {
            row.email = row.email.trim().toLowerCase();
            row.phone = normalizePhone(row.phone);
            await User.create(row, client, true);
            users++;
          } else {
            await Session.create(row, client, true);
            sessions++;
          }
        }
      } finally { lines.close(); input.destroy(); }
    }
    const digest = hash.digest("hex");
    if (digest !== preflight.archiveDigest) {
      const error = new Error("Archive changed after preflight; no records were imported");
      error.code = "ARCHIVE_CHANGED_AFTER_PREFLIGHT";
      throw error;
    }
    const prior = await client.query("SELECT 1 FROM takatak_backend.archive_import WHERE digest = $1", [digest]);
    if (!prior.rowCount) {
      if (!users) throw new Error("Empty user archive");
      const occupied = await client.query("SELECT 1 FROM takatak_backend.users LIMIT 1");
      if (occupied.rowCount) throw new Error("Import target already contains accounts");
      await client.query("INSERT INTO takatak_backend.users SELECT * FROM stage_users");
      await client.query("INSERT INTO takatak_backend.sessions SELECT * FROM stage_sessions");
      await client.query("INSERT INTO takatak_backend.archive_import(digest) VALUES ($1)", [digest]);
    }
    await client.query("COMMIT");
    return { users, sessions, alreadyImported: !!prior.rowCount };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally { client.release(); }
}
if (require.main === module) importArchive(...process.argv.slice(2)).then(report => console.log(JSON.stringify(report)))
  .catch(() => { console.error("Import failed; check archive format, unique identities, ownership and target configuration"); process.exitCode = 1; })
  .finally(db.close);
module.exports = { importArchive, revive };
