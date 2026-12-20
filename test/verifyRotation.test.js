"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { generateKeyPairSync, createPublicKey } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { verifyRotation } = require("../scripts/verify-rotation");

const legacyN = createPublicKey(fs.readFileSync(path.join(__dirname, "..", "keys", "public.pem"), "utf8")).export({ format: "jwk" }).n;
const EXPECTED_SHA = "a".repeat(40);
const DIFFERENT_SHA = "b".repeat(40);
const jwkOf = (publicKey, kid) => ({ ...publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" });
const fakeFetch = (routes) => async (url) => {
  const r = routes[new URL(url).pathname];
  return { status: r ? r.status : 404, json: async () => r && r.body };
};
const ok = (body) => ({ status: 200, body });

test("passes for a new key, new kid and matching revision", async () => {
  const { publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const results = await verifyRotation({
    baseUrl: "https://backend.takatak.ca", expectedSha: EXPECTED_SHA, expectedKid: "takatak-2026-12", legacyN,
    fetchImpl: fakeFetch({
      "/health/live": ok({ status: "ok" }), "/health/ready": ok({ status: "ready" }), "/health/version": ok({ revision: EXPECTED_SHA }),
      "/auth/well-known/jwks.json": ok({ keys: [jwkOf(publicKey, "takatak-2026-12")] }),
    }),
  });
  assert.deepEqual(results.filter((r) => !r.ok), []);
});

test("fails when the legacy key or kid is still served and the SHA differs", async () => {
  const legacy = createPublicKey(fs.readFileSync(path.join(__dirname, "..", "keys", "public.pem"), "utf8"));
  const results = await verifyRotation({
    baseUrl: "https://backend.takatak.ca", expectedSha: EXPECTED_SHA, expectedKid: "takatak-key", legacyN,
    fetchImpl: fakeFetch({
      "/health/live": ok({ status: "ok" }), "/health/ready": ok({ status: "ready" }), "/health/version": ok({ revision: DIFFERENT_SHA }),
      "/auth/well-known/jwks.json": ok({ keys: [jwkOf(legacy, "takatak-key")] }),
    }),
  });
  const failed = results.filter((r) => !r.ok).map((r) => r.name);
  assert.equal(failed.length, 3);
  assert.ok(results.every((r) => !String(r.detail).includes(legacyN)));
});

test("invalid expected SHA or KID fails before any GET", async () => {
  let requests = 0;
  const fetchImpl = async () => { requests++; throw new Error("unexpected network request"); };
  await assert.rejects(verifyRotation({
    baseUrl: "https://backend.takatak.ca", expectedSha: "abc123", expectedKid: "new-kid", legacyN, fetchImpl,
  }), /full 40-character/);
  await assert.rejects(verifyRotation({
    baseUrl: "https://backend.takatak.ca", expectedSha: EXPECTED_SHA, expectedKid: "  ", legacyN, fetchImpl,
  }), /full 40-character/);
  assert.equal(requests, 0);
});

test("matching revision on an HTTP error still fails", async () => {
  const { publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const results = await verifyRotation({
    baseUrl: "https://backend.takatak.ca", expectedSha: EXPECTED_SHA, expectedKid: "new-kid", legacyN,
    fetchImpl: fakeFetch({
      "/health/live": ok({ status: "ok" }), "/health/ready": ok({ status: "ready" }),
      "/health/version": { status: 503, body: { revision: EXPECTED_SHA } },
      "/auth/well-known/jwks.json": ok({ keys: [jwkOf(publicKey, "new-kid")] }),
    }),
  });
  assert.deepEqual(results.filter(r => !r.ok).map(r => r.name), [
    "/health/version revision equals EXPECTED_SHA",
  ]);
});

test("rotation proof rejects a different origin and misleading HTTP 200 responses", async () => {
  let requests = 0;
  await assert.rejects(verifyRotation({
    baseUrl: "https://example.test", fetchImpl: async () => { requests++; },
  }), /production origin/);
  assert.equal(requests, 0);
  const results = await verifyRotation({
    baseUrl: "https://backend.takatak.ca", expectedSha: EXPECTED_SHA, expectedKid: "new",
    fetchImpl: fakeFetch({
      "/health/live": ok({}), "/health/ready": ok({ status: "not_ready" }),
      "/health/version": ok({ revision: EXPECTED_SHA }),
      "/auth/well-known/jwks.json": ok({ keys: [{ alg: "RS256", kid: "new", kty: "RSA", use: "sig" }] }),
    }),
  });
  assert.ok(results.filter(r => !r.ok).length >= 3);
});
