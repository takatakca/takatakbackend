"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const jwt = require("jsonwebtoken");
const Session = require("../models/Session");
const User = require("../models/User");
const { loadPrivateKey, loadPublicKey, decodePem } = require("../utils/signingKeys");
const { inspectReleaseEnvironment } = require("../scripts/check-release-readiness");
const { hashToken, randomToken } = require("../utils/tokenHelpers");

const KEY_VARS = ["JWT_PRIVATE_KEY", "JWT_PUBLIC_KEY", "PRIVATE_KEY_PATH", "PUBLIC_KEY_PATH", "JWT_KEY_ID"];

function keyPair() {
  return crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
}

function makeReleaseRoot(t, revision) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "takatak-signing-preflight-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, ".build"), { recursive: true });
  fs.writeFileSync(path.join(root, ".build", "release.json"), JSON.stringify({ revision }));
  fs.mkdirSync(path.join(root, "keys"), { recursive: true });
  fs.copyFileSync(path.join(__dirname, "..", "keys", "public.pem"), path.join(root, "keys", "public.pem"));
  return root;
}

// Run with only the given key variables set, restoring the worker afterwards.
function useKeyEnv(t, values) {
  const before = Object.fromEntries(KEY_VARS.map(name => [name, process.env[name]]));
  for (const name of KEY_VARS) delete process.env[name];
  Object.assign(process.env, values);
  t.after(() => {
    for (const [name, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
}

const pair = keyPair();

test("PEM from an environment variable is accepted plain, \\n-escaped or base64", () => {
  const escaped = pair.privateKey.trim().replace(/\n/g, "\\n");
  const base64 = Buffer.from(pair.privateKey).toString("base64");
  for (const value of [pair.privateKey, escaped, base64]) {
    const pem = decodePem(value, "JWT_PRIVATE_KEY");
    assert.equal(crypto.createPrivateKey(pem).asymmetricKeyType, "rsa");
  }
  assert.throws(() => decodePem("not a key", "JWT_PRIVATE_KEY"), /JWT_PRIVATE_KEY must contain a PEM key/);
});

test("signing requires an injected key and never reads a file", () => {
  const env = {
    JWT_PRIVATE_KEY: pair.privateKey,
    JWT_PUBLIC_KEY: pair.publicKey,
    PRIVATE_KEY_PATH: "ignored.pem",
    PUBLIC_KEY_PATH: "ignored.pem",
  };
  assert.ok(loadPrivateKey(env).trim() === pair.privateKey.trim());
  assert.ok(loadPublicKey(env).trim() === pair.publicKey.trim());
  for (const value of [undefined, "", "  "]) {
    assert.throws(() => loadPrivateKey({ ...env, JWT_PRIVATE_KEY: value }), /JWT_PRIVATE_KEY is not configured/);
  }
});

test("verification requires an explicit public key and rejects signing material", () => {
  assert.throws(() => loadPublicKey({ NODE_ENV: "production" }), /JWT_PUBLIC_KEY/);
  assert.throws(() => loadPublicKey({ JWT_PUBLIC_KEY: pair.privateKey }), /SPKI public key/);
});

test("app signs, refreshes from cookies only, verifies and publishes JWKS using env keys alone", async t => {
  useKeyEnv(t, {
    JWT_PRIVATE_KEY: pair.privateKey.trim().replace(/\n/g, "\\n"),
    JWT_PUBLIC_KEY: Buffer.from(pair.publicKey).toString("base64"),
    JWT_KEY_ID: "takatak-env-2026",
  });

  t.mock.method(require("../config/connectDb"), "initialized", () => true);
  const { app } = require("../index");
  assert.ok(app.router.stack.some(layer => layer.name === "cookieParser"), "cookie-parser is mounted");

  const sid = "22222222-2222-4222-8222-222222222222";
  const userId = "507f1f77bcf86cd799439011";
  const refreshToken = randomToken(48);
  const session = { _id: sid, userId, revoked: false,
    expiresAt: new Date(Date.now() + 3_600_000), refreshHash: hashToken(refreshToken) };
  t.mock.method(Session, "findById", async () => session);
  t.mock.method(Session, "findOneAndUpdate", async (_filter, changes) => ({ ...session, ...changes.$set }));
  t.mock.method(Session, "findOne", () => ({ select: async () => ({ _id: sid }) }));
  let deleted;
  t.mock.method(Session, "deleteOne", async filter => { deleted = filter; });
  t.mock.method(User, "findById", () => ({
    select: async () => ({ _id: userId, isVerified: true, role: "user", email: "member@example.com" }),
  }));

  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;

  // No bearer token and no body: an expired access JWT must not block refresh.
  const refreshed = await fetch(base + "/auth/refresh", {
    method: "POST",
    headers: { cookie: "sid=" + sid + "; refresh_token=" + refreshToken },
  });
  assert.equal(refreshed.status, 200);
  const { accessToken } = await refreshed.json();
  const decoded = jwt.verify(accessToken, pair.publicKey, { algorithms: ["RS256"], issuer: "https://takatak.ca", complete: true });
  assert.equal(decoded.header.kid, "takatak-env-2026");
  assert.equal(decoded.payload.sub, userId);
  assert.ok(refreshed.headers.get("set-cookie")?.includes("refresh_token="));

  // The verifier reads JWT_PUBLIC_KEY, not keys/public.pem.
  const logout = await fetch(base + "/auth/logout", {
    method: "POST",
    headers: { authorization: "Bearer " + accessToken },
  });
  assert.equal(logout.status, 200);
  assert.deepEqual(deleted, { _id: sid, userId });

  const jwks = await (await fetch(base + "/auth/well-known/jwks.json")).json();
  const published = crypto.createPublicKey({ key: jwks.keys[0], format: "jwk" });
  assert.ok(published.equals(crypto.createPublicKey(pair.publicKey)));
  assert.equal(jwks.keys[0].kid, "takatak-env-2026");
});

test("release preflight accepts inline keys and rejects the exposed legacy public key", t => {
  const buildSha = "a".repeat(40);
  const root = makeReleaseRoot(t, buildSha);
  const vars = {
    NODE_ENV: "production",
    DATABASE_URL: "postgresql://localhost:5432/takatak",
    SOURCE_COMMIT: buildSha,
    JWT_PRIVATE_KEY: Buffer.from(pair.privateKey).toString("base64"),
    JWT_PUBLIC_KEY: pair.publicKey.trim().replace(/\n/g, "\\n"),
    JWT_KEY_ID: "new-takatak-key-2026",
    ISSUER: "https://takatak.ca",
    CORS_ORIGINS: "https://takatak.ca,https://www.takatak.ca",
  };
  assert.deepEqual(inspectReleaseEnvironment(vars, root), { ok: true, errors: [] });

  const exposed = fs.readFileSync(path.join(__dirname, "..", "keys", "public.pem"), "utf8");
  const result = inspectReleaseEnvironment({ ...vars, JWT_PUBLIC_KEY: exposed }, root);
  assert.ok(result.errors.some(message => message.includes("publicly exposed legacy key")));
  assert.ok(!JSON.stringify(result).includes("BEGIN"));

  const { JWT_PUBLIC_KEY: _omit, ...withoutPublic } = vars;
  assert.ok(inspectReleaseEnvironment(withoutPublic, root).errors
    .some(message => message.includes("JWT_PUBLIC_KEY (or PUBLIC_KEY_PATH) is missing")));
});
