"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { generateKeyPairSync, randomBytes, randomUUID, createPublicKey } = require("node:crypto");
const { once } = require("node:events");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const mail = require("@sendgrid/mail");

// Use only a loopback MongoDB and an independently generated database name.
// An inherited MONGO_URI must never select the test's cleanup target.
test("customer registers, verifies email, opens dashboard, refreshes and signs out against MongoDB", async t => {
  const port = Number(process.env.TEST_MONGO_PORT || 27017);
  assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
  const database = "takatak_ci_" + randomUUID().replaceAll("-", "");
  const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
  Object.assign(process.env, {
    MONGO_URI: `mongodb://127.0.0.1:${port}/${database}?directConnection=true&serverSelectionTimeoutMS=10000`,
    NODE_ENV: "production",
    JWT_PRIVATE_KEY: keys.privateKey.export({ type: "pkcs8", format: "pem" }),
    JWT_PUBLIC_KEY: keys.publicKey.export({ type: "spki", format: "pem" }),
    JWT_KEY_ID: "ci-session", ISSUER: "https://issuer.example.test",
    PASSWORD_ENCRYPT_SECRET: randomBytes(32).toString("hex"),
    SENDER_EMAIL: "service@example.test", SENDGRID_API_KEY: "SG.test",
    TAKATAK_LEGACY_AUTH_RETIRED: "false", UPMIND_KEY: "", UPMIND_BRAND_ID: "",
  });

  let otp;
  const email = "customer@example.test";
  t.mock.method(mail, "send", async message => {
    assert.equal(message.to, email);
    otp = message.text.match(/\b\d{6}\b/)[0];
  });

  const { app } = require("../index");
  await require("../config/connectDb")();
  let server;
  t.after(async () => {
    try {
      if (server) await new Promise(resolve => server.close(resolve));
      await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  });
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const post = (path, body, headers) => fetch(base + path, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const dashboard = token => fetch(base + "/user/dashboard", {
    headers: { authorization: "Bearer " + token },
  });
  function cookies(response) {
    const values = response.headers.getSetCookie();
    assert.equal(values.length, 2);
    for (const value of values) {
      assert.match(value, /; HttpOnly/i);
      assert.match(value, /; Secure/i);
    }
    return values.map(value => value.split(";")[0]).join("; ");
  }

  assert.equal((await fetch(base + "/health/ready")).status, 200);
  const registered = await post("/auth/register", {
    email, username: "customer", firstName: "Customer", lastName: "Test",
    phone: "+15145550101", password: randomBytes(24).toString("hex"),
  });
  assert.equal(registered.status, 201);
  const { userId } = await registered.json();
  assert.ok(otp);
  const verified = await post("/auth/verify-otp", { email, otp });
  assert.equal(verified.status, 200);
  const originalCookies = cookies(verified);
  const { token } = await verified.json();
  const jwks = await fetch(base + "/auth/well-known/jwks.json");
  assert.equal(jwks.status, 200);
  const [key] = (await jwks.json()).keys;
  assert.equal(key.kid, process.env.JWT_KEY_ID);
  const claims = jwt.verify(token, createPublicKey({ key, format: "jwk" }), {
    algorithms: ["RS256"], issuer: process.env.ISSUER,
  });
  assert.equal(claims.sub, userId);

  const summary = await dashboard(token);
  assert.equal(summary.status, 200);
  const profile = await summary.json();
  assert.equal(profile.user.id, userId);
  assert.equal(profile.user.email, email);
  assert.equal(profile.integrationStatus, "not_linked");

  const refreshed = await post("/auth/refresh", {}, { cookie: originalCookies });
  assert.equal(refreshed.status, 200);
  const rotatedCookies = cookies(refreshed);
  assert.notEqual(rotatedCookies, originalCookies);
  const { accessToken } = await refreshed.json();
  assert.equal((await dashboard(accessToken)).status, 200);
  assert.equal((await post("/auth/refresh", {}, { cookie: originalCookies })).status, 401);
  const logout = await post("/auth/logout", {}, { authorization: "Bearer " + accessToken });
  assert.equal(logout.status, 200);
  assert.equal((await dashboard(accessToken)).status, 401);
  assert.equal((await post("/auth/refresh", {}, { cookie: rotatedCookies })).status, 401);
});
