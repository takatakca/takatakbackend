"use strict";

// Coolify can supply a private connection URL for an existing resource or the
// individual libpq settings for a bundled PostgreSQL service. Never log credentials.
function postgresConfig(env = process.env) {
  if (env.DATABASE_URL) {
    let url;
    try { url = new URL(env.DATABASE_URL); } catch { throw new Error("Invalid PostgreSQL DATABASE_URL"); }
    if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || url.pathname.length < 2) {
      throw new Error("DATABASE_URL must identify a PostgreSQL host and database");
    }
    return { connectionString: env.DATABASE_URL };
  }
  if (!env.PGHOST || !env.PGDATABASE || !env.PGUSER || !env.PGPASSWORD) {
    throw new Error("Set DATABASE_URL or PGHOST, PGDATABASE, PGUSER and PGPASSWORD");
  }
  const port = Number(env.PGPORT || 5432);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PGPORT");
  return { host: env.PGHOST, database: env.PGDATABASE, user: env.PGUSER, password: env.PGPASSWORD, port };
}
module.exports = { postgresConfig };
