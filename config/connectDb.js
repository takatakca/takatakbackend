"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { Pool } = require("pg");

let pool;
let initialized = false;

function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString || !/^postgres(?:ql)?:\/\//.test(connectionString)) {
      throw new Error("DATABASE_URL must identify the backend PostgreSQL database");
    }
    pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 3000,
      statement_timeout: 10000, application_name: "takatakbackend" });
    pool.on("error", () => console.error("PostgreSQL idle connection lost"));
  }
  return pool;
}

async function initialize() {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(173001, 1)");
    const { rows } = await client.query("SELECT to_regclass('takatak_backend.schema_version') AS installed");
    if (!rows[0].installed) {
      await client.query(fs.readFileSync(path.join(__dirname, "../db/001-initial.sql"), "utf8"));
    }
    const result = await client.query("SELECT max(version) AS version FROM takatak_backend.schema_version");
    if (result.rows[0].version !== 1) throw new Error("Unsupported backend schema version");
    await client.query("COMMIT");
    initialized = true;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

function query(sql, values) { return getPool().query(sql, values); }
async function ready() {
  if (!initialized) return false;
  try {
    const result = await query("SELECT version FROM takatak_backend.schema_version WHERE version = 1");
    return result.rowCount === 1;
  } catch { return false; }
}
async function close() {
  initialized = false;
  if (pool) await pool.end();
  pool = undefined;
}
module.exports = { initialize, query, getPool, ready, initialized: () => initialized, close };
