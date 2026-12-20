"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { inspectBuildProvenance, inspectReleaseEnvironment } = require("../scripts/check-release-readiness");

const sha = "a".repeat(40);
const otherSha = "b".repeat(40);

function makeRoot(t, revision) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "takatak-release-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  if (revision !== undefined) {
    fs.mkdirSync(path.join(root, ".build"), { recursive: true });
    fs.writeFileSync(path.join(root, ".build", "release.json"), JSON.stringify({ revision }));
  }
  return root;
}

test("build provenance requires a manifest and rejects conflicting runtime revisions", t => {
  const root = makeRoot(t, sha);
  assert.deepEqual(inspectBuildProvenance({ SOURCE_COMMIT: sha }, root), {
    ok: true, revision: sha, errors: [],
  });

  const sourceMismatch = inspectBuildProvenance({ SOURCE_COMMIT: otherSha }, root);
  assert.equal(sourceMismatch.ok, false);
  assert.ok(sourceMismatch.errors.includes("SOURCE_COMMIT does not match build revision manifest"));

  const runtimeMismatch = inspectBuildProvenance({
    SOURCE_COMMIT: sha,
    RELEASE_SHA: otherSha,
    RENDER_GIT_COMMIT: "invalid",
  }, root);
  assert.ok(runtimeMismatch.errors.includes("RELEASE_SHA does not match build revision manifest"));
  assert.ok(runtimeMismatch.errors.includes("RENDER_GIT_COMMIT must be a full 40-character Git SHA when set"));

  const missingRoot = makeRoot(t);
  const missing = inspectBuildProvenance({ SOURCE_COMMIT: sha }, missingRoot);
  assert.ok(missing.errors.includes("Build revision manifest is missing or invalid"));

  const invalidRoot = makeRoot(t, "invalid");
  assert.ok(inspectBuildProvenance({ SOURCE_COMMIT: sha }, invalidRoot).errors
    .includes("Build revision manifest is missing or invalid"));
});

test("production release preflight requires an injected signing key and matching external public key", t => {
  const dir = makeRoot(t, sha);
  const keysDir = path.join(dir, "keys");
  fs.mkdirSync(keysDir, { recursive: true });
  const first = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const legacy = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const publicPath = path.join(dir, "public.pem");
  fs.writeFileSync(publicPath, first.publicKey, { mode: 0o600 });
  fs.writeFileSync(path.join(keysDir, "public.pem"), legacy.publicKey, { mode: 0o600 });
  const vars = {
    NODE_ENV: "production",
    DATABASE_URL: "postgresql://localhost:5432/takatak",
    SOURCE_COMMIT: sha,
    JWT_PRIVATE_KEY: first.privateKey,
    PUBLIC_KEY_PATH: publicPath,
    JWT_KEY_ID: "new-takatak-key-2026",
    ISSUER: "https://takatak.ca",
    CORS_ORIGINS: "https://takatak.ca,https://www.takatak.ca",
  };
  assert.deepEqual(inspectReleaseEnvironment(vars, dir), { ok: true, errors: [] });
  const pathOnly = { ...vars, JWT_PRIVATE_KEY: "", PRIVATE_KEY_PATH: "ignored.pem" };
  assert.ok(inspectReleaseEnvironment(pathOnly, dir).errors.includes("JWT_PRIVATE_KEY is missing"));
  assert.ok(inspectReleaseEnvironment({ ...vars, JWT_KEY_ID: "takatak-key" }, dir).errors
    .some(message => message.includes("legacy signing key")));

  const missingDenylistRoot = makeRoot(t, sha);
  assert.ok(!inspectReleaseEnvironment(vars, missingDenylistRoot).ok, "missing public denylist blocks release");

  const second = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  fs.writeFileSync(publicPath, second.publicKey);
  assert.ok(inspectReleaseEnvironment(vars, dir).errors.some(message => message.includes("do not match")));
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
  assert.ok(result.errors.includes("Build revision manifest is missing or invalid"));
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
