"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { inspectReleaseEnvironment } = require("../scripts/check-release-readiness");

test("production release preflight requires an injected signing key and matching external public key", t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "takatak-release-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const first = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const publicPath = path.join(dir, "public.pem");
  fs.writeFileSync(publicPath, first.publicKey, { mode: 0o600 });
  const vars = {
    NODE_ENV: "production",
    DATABASE_URL: "postgresql://localhost:5432/takatak",
    JWT_PRIVATE_KEY: first.privateKey,
    PUBLIC_KEY_PATH: publicPath,
    JWT_KEY_ID: "new-takatak-key-2026",
    ISSUER: "https://takatak.ca",
    CORS_ORIGINS: "https://takatak.ca,https://www.takatak.ca",
  };
  assert.deepEqual(inspectReleaseEnvironment(vars), { ok: true, errors: [] });
  const pathOnly = { ...vars, JWT_PRIVATE_KEY: "", PRIVATE_KEY_PATH: "ignored.pem" };
  assert.ok(inspectReleaseEnvironment(pathOnly).errors.includes("JWT_PRIVATE_KEY is missing"));
  assert.ok(!inspectReleaseEnvironment(vars, dir).ok, "missing public denylist blocks release");
  assert.ok(inspectReleaseEnvironment({ ...vars, JWT_KEY_ID: "takatak-key" })
    .errors.some(message => message.includes("legacy signing key")));

  const second = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  fs.writeFileSync(publicPath, second.publicKey);
  assert.ok(inspectReleaseEnvironment(vars).errors.some(message => message.includes("do not match")));
});

test("release preflight fails closed on missing secrets and unsafe origins", () => {
  const result = inspectReleaseEnvironment({
    NODE_ENV: "production",
    CORS_ORIGINS: "https://takatak.ca,https://untrusted.example/path",
    JWT_KEY_ID: "new-key",
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(message => message.includes("JWT_PRIVATE_KEY")));
  assert.ok(result.errors.some(message => message.includes("CORS_ORIGINS")));
  assert.ok(!JSON.stringify(result).includes("secret-value-should-not-appear"));
});

test("private Coolify database settings preserve passwords and reject incomplete config", () => {
  const { postgresConfig } = require("../config/postgres");
  const vars = { PGHOST: "db", PGUSER: "backend", PGDATABASE: "backend", PGPASSWORD: "test:/with@symbols" };
  assert.ok(postgresConfig(vars).password === vars.PGPASSWORD);
  assert.throws(() => postgresConfig({ ...vars, PGHOST: "" }));
  assert.throws(() => postgresConfig({ ...vars, PGPORT: "invalid" }));
  assert.throws(() => postgresConfig({ ...vars, DATABASE_URL: "https://example.test" }));
});
