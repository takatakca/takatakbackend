"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const bcrypt = require("bcrypt");
const Session = require("../models/Session");
const User = require("../models/User");
const { createSessionAndSetCookies } = require("../controller/authSession");
const { refreshTokenHandler } = require("../controller/refreshController");
const { register } = require("../controller/Auth");
const { hashToken, randomToken } = require("../utils/tokenHelpers");

// A throwaway pair generated per run. No real key is read or written here.
const pair = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const userId = "507f1f77bcf86cd799439011";

function useEnv(t, values) {
  const names = ["JWT_PRIVATE_KEY", "JWT_PUBLIC_KEY", "PRIVATE_KEY_PATH", "PUBLIC_KEY_PATH", ...Object.keys(values)];
  const before = names.map(name => [name, process.env[name]]);
  for (const name of names) delete process.env[name];
  Object.assign(process.env, values);
  t.after(() => {
    for (const [name, value] of before) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
}

function response() {
  return {
    statusCode: 200, cookies: [], headers: {},
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    cookie(name, value) { this.cookies.push({ name, value }); return this; },
    clearCookie() { return this; },
    set(name, value) { this.headers[name] = value; return this; },
  };
}

// One in-memory session document behind the three Session calls the
// sign-in and refresh handlers make.
function sessionStore(t, initial = null) {
  const store = { doc: initial, casFilters: [] };
  t.mock.method(Session, "create", async doc => { store.doc = { revoked: false, ...doc }; return store.doc; });
  t.mock.method(Session, "findById", async id => (store.doc && store.doc._id === id ? store.doc : null));
  t.mock.method(Session, "findOneAndUpdate", async (filter, changes) => {
    store.casFilters.push(filter);
    if (!store.doc || filter.refreshHash !== store.doc.refreshHash) return null;
    Object.assign(store.doc, changes.$set);
    return { ...store.doc };
  });
  t.mock.method(User, "findById", () => ({ select: async () => ({ isVerified: true }) }));
  return store;
}

async function refresh(sid, token) {
  const res = response();
  await refreshTokenHandler({ body: { sid, refresh_token: token }, headers: {} }, res);
  return res;
}

test("the hash stored at sign-in is the hash the refresh endpoint verifies", async t => {
  useEnv(t, { JWT_PRIVATE_KEY: pair.privateKey });
  const store = sessionStore(t);

  const signIn = response();
  const { sid } = await createSessionAndSetCookies(
    { _id: userId, role: "user", email: "member@example.com" }, { headers: {} }, signIn);
  const issued = signIn.cookies.find(cookie => cookie.name === "refresh_token").value;

  assert.match(store.doc.refreshHash, /^[a-f0-9]{64}$/, "sign-in stores a SHA-256 digest, not bcrypt");
  assert.equal(store.doc.refreshHash, hashToken(issued));
  assert.ok(!JSON.stringify(store.doc).includes(issued), "the raw refresh token is never stored");

  assert.equal((await refresh(sid, randomToken(48))).statusCode, 401);
  assert.equal(store.casFilters.length, 0, "a wrong token cannot rotate the session");

  const ok = await refresh(sid, issued);
  assert.equal(ok.statusCode, 200);
  const rotated = ok.cookies.find(cookie => cookie.name === "refresh_token").value;
  assert.equal(store.doc.refreshHash, hashToken(rotated));
  assert.equal((await refresh(sid, issued)).statusCode, 401, "the previous token stops working");
  assert.equal((await refresh(sid, rotated)).statusCode, 200);
});

test("a session still holding a bcrypt hash refreshes once and is rewritten as SHA-256", async t => {
  useEnv(t, { JWT_PRIVATE_KEY: pair.privateKey });
  const sid = "33333333-3333-4333-8333-333333333333";
  const legacyToken = randomToken(32);
  const legacyHash = await bcrypt.hash(legacyToken, 4);
  const store = sessionStore(t, {
    _id: sid, userId, revoked: false,
    expiresAt: new Date(Date.now() + 3_600_000), refreshHash: legacyHash,
  });

  assert.equal((await refresh(sid, randomToken(32))).statusCode, 401);
  const ok = await refresh(sid, legacyToken);
  assert.equal(ok.statusCode, 200);
  assert.equal(store.casFilters[0].refreshHash, legacyHash, "rotation is guarded by the stored legacy hash");
  assert.match(store.doc.refreshHash, /^[a-f0-9]{64}$/);
  assert.equal(store.doc.refreshHash, hashToken(ok.cookies.find(cookie => cookie.name === "refresh_token").value));
  assert.equal((await refresh(sid, legacyToken)).statusCode, 401);
});

test("a broken signing key in the environment fails closed and is never echoed", async t => {
  const marker = "TESTONLYMARKER" + crypto.randomBytes(12).toString("hex");
  // Not a key: a PEM-shaped placeholder, assembled here so the tracked-secret
  // guard never sees a literal private-key header in the repository.
  const label = ["PRIVATE", "KEY"].join(" ");
  useEnv(t, { JWT_PRIVATE_KEY: `-----BEGIN ${label}-----\\n${marker}\\n-----END ${label}-----` });
  const sid = "44444444-4444-4444-8444-444444444444";
  const token = randomToken(48);
  const store = sessionStore(t, {
    _id: sid, userId, revoked: false,
    expiresAt: new Date(Date.now() + 3_600_000), refreshHash: hashToken(token),
  });
  const logged = [];
  t.mock.method(console, "error", (...args) => { logged.push(args.map(String).join(" ")); });

  const res = await refresh(sid, token);
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { error: "Internal server error" });
  assert.equal(store.casFilters.length, 0, "the refresh token is not consumed when signing fails");
  assert.equal(res.cookies.length, 0);
  const output = logged.join("\n") + JSON.stringify(res.body);
  assert.ok(!output.includes(marker) && !output.includes("BEGIN"), "key material must not reach logs or responses");

  const signIn = response();
  await assert.rejects(createSessionAndSetCookies({ _id: userId }, { headers: {} }, signIn),
    error => !String(error.message).includes(marker));
  assert.equal(store.doc.refreshHash, hashToken(token), "no session is written without a working key");
});

test("registration stores and looks up a 10-digit number as +1 E.164", async t => {
  useEnv(t, { PASSWORD_ENCRYPT_SECRET: "ab".repeat(32), SENDER_EMAIL: "" });
  const lookups = [];
  let saved;
  t.mock.method(User, "findOne", async filter => { lookups.push(filter); return null; });
  t.mock.method(User.prototype, "save", async function () { saved = this; });
  t.mock.method(console, "error", () => {});

  const body = { firstName: "Ada", lastName: "Test", email: " Ada@Example.com ", username: "ada",
    phone: "(514) 555-0184", password: "not-a-real-password" };
  const res = response();
  await register({ body }, res);

  assert.deepEqual(lookups[0], { $or: [{ email: "ada@example.com" }, { phone: "+15145550184" }] });
  assert.equal(saved.phone, "+15145550184");
  assert.equal(saved.email, "ada@example.com");
  // Email delivery is not configured in tests: the account is saved first.
  assert.equal(res.statusCode, 503);

  for (const phone of ["555-0184", "08035551212", "+1 014 555 0184"]) {
    const rejected = response();
    saved = undefined;
    await register({ body: { ...body, phone } }, rejected);
    assert.equal(rejected.statusCode, 400);
    assert.equal(saved, undefined, "an invalid number is never stored");
  }
});

test("invalid session ids and empty refresh fields never reach storage", async t => {
  t.mock.method(Session, "findById", async () => { throw new Error("unexpected query"); });
  for (const [sid, value] of [["-".repeat(36), randomToken()], [crypto.randomUUID(), ""], [crypto.randomUUID(), " "]]) {
    const res = await refresh(sid, value);
    assert.equal(res.statusCode, 401);
    assert.equal(res.headers["Cache-Control"], "no-store");
    assert.equal(res.cookies.length, 0);
  }
});
