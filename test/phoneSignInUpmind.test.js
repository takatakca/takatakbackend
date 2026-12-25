"use strict";
// SMS proves the phone number only. Upmind billing records are matched and created
// by email address, so only the email-OTP sign-in may link or provision one.
// Every provider below is a local stub; nothing leaves this process.
const test = require("node:test");
const assert = require("node:assert/strict");
const { generateKeyPairSync, randomBytes } = require("node:crypto");
const bcrypt = require("bcrypt");
const axios = require("axios");

process.env.UPMIND_KEY = "test-key-not-for-production";
process.env.UPMIND_BRAND_ID = "brand-test";
process.env.PASSWORD_ENCRYPT_SECRET = randomBytes(32).toString("hex");
process.env.JWT_PRIVATE_KEY = generateKeyPairSync("rsa", { modulusLength: 2048 })
  .privateKey.export({ type: "pkcs8", format: "pem" });

// Both modules capture these at load time, so they are stubbed before requiring them.
const upmind = { requests: [], candidates: [] };
axios.create = () => ({
  get: async url => {
    upmind.requests.push(["GET", url]);
    return { data: { status: "ok", data: upmind.candidates, total: upmind.candidates.length } };
  },
  post: async url => {
    upmind.requests.push(["POST", url]);
    return { data: { id: "provisioned-client" } };
  },
});
let twilioCheck = async () => ({ valid: true });
require("../utils/sendOtpToPhone").checkOtpFromPhone = (...args) => twilioCheck(...args);

const Users = require("../models/User");
const Session = require("../models/Session");
const { encrypt } = require("../utils/crypto");
const { verifyOtp } = require("../controller/Auth");

const phone = "+15145550184";

// The one stored row, behind the same model calls the controller and lease helpers make.
function store(t, fields) {
  const row = {
    _id: "507f1f77bcf86cd799439011", phone, email: "customer@example.test", firstName: "Test", lastName: "Customer",
    isVerified: false, upmindClientId: null, encryptedPassword: encrypt("registration-password"), ...fields,
  };
  const matches = filter => Object.entries(filter).every(([key, value]) => {
    if (key === "$or" || value === null || typeof value === "object") return true;
    return row[key] === value;
  });
  const apply = changes => {
    for (const [key, value] of Object.entries(changes.$set || {})) row[key] = value;
    for (const [key, value] of Object.entries(changes.$inc || {})) row[key] = (row[key] || 0) + value;
    for (const key of Object.keys(changes.$unset || {})) row[key] = null;
  };
  const found = () => ({ ...row });
  t.mock.method(Users, "find", () => ({ limit: () => ({ select: async () => [found()] }) }));
  t.mock.method(Users, "findOne", () => ({ select: async () => found() }));
  t.mock.method(Users, "findOneAndUpdate", (filter, changes) => ({
    select: async () => {
      if (!matches(filter)) return null;
      apply(changes);
      return found();
    },
  }));
  t.mock.method(Users, "updateOne", async (filter, changes) => {
    if (!matches(filter)) return { matchedCount: 0 };
    apply(changes);
    return { matchedCount: 1 };
  });
  t.mock.method(Session, "create", async doc => doc);
  upmind.requests = [];
  upmind.candidates = [{ id: "email-owner-client", email: row.email, brand_id: "brand-test" }];
  return row;
}

async function verify(body) {
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
    cookie() { return this; },
    set() { return this; },
  };
  await verifyOtp({ body, headers: {} }, res);
  return res;
}

test("SMS sign-in neither links nor provisions a billing account by an unproven email", async t => {
  for (const candidates of [undefined, []]) {
    await t.test(candidates ? "no record for that email yet" : "a record exists for that email", async sub => {
      const row = store(sub);
      if (candidates) upmind.candidates = candidates;
      const res = await verify({ phone, otp: "123456" });
      assert.equal(res.statusCode, 200);
      assert.ok(res.body.token, "the phone owner is still signed in");
      assert.equal(res.body.upmindClientId, null);
      assert.equal(row.upmindClientId, null);
      assert.deepEqual(upmind.requests, []);
    });
  }
});

test("SMS sign-in keeps an existing billing link and drops the stored temporary password", async t => {
  const row = store(t, { isVerified: true, upmindClientId: "linked-client" });
  const res = await verify({ phone, otp: "123456" });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.upmindClientId, "linked-client");
  assert.equal(row.upmindClientId, "linked-client");
  assert.equal(row.encryptedPassword, null);
  assert.deepEqual(upmind.requests, []);
});

test("email-OTP sign-in still links the billing account for that proven address", async t => {
  const row = store(t, { userotp: await bcrypt.hash("654321", 4), regTokenExpires: new Date(Date.now() + 60000) });
  const res = await verify({ email: row.email, otp: "654321" });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.upmindClientId, "email-owner-client");
  assert.equal(row.upmindClientId, "email-owner-client");
});

test("an expired or exhausted SMS verification is a client error, not a server fault", async t => {
  t.mock.method(console, "error", () => {});
  t.after(() => { twilioCheck = async () => ({ valid: true }); });
  for (const [status, expected] of [[404, 400], [429, 429], [500, 500], [401, 500]]) {
    const row = store(t);
    twilioCheck = async () => { throw Object.assign(new Error("provider"), { status, code: 20000 + status }); };
    const res = await verify({ phone, otp: "123456" });
    assert.equal(res.statusCode, expected, "provider status " + status);
    assert.equal(res.body.token, undefined);
    assert.equal(row.isVerified, false);
    t.mock.restoreAll();
    t.mock.method(console, "error", () => {});
  }
});
