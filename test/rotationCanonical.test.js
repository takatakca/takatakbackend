"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { generateKeyPairSync } = require("node:crypto");
const { verifyRotation } = require("../scripts/verify-rotation");
const expectedSha = "a".repeat(40);
const expectedKid = "fixture-current";
const makeKey = () => ({ ...generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ format: "jwk" }), kid: expectedKid, alg: "RS256", use: "sig" });
const oldKey = makeKey();
const newKey = makeKey();
const pad = n => Buffer.concat([Buffer.from([0]), Buffer.from(n, "base64url")]).toString("base64url");
async function verify(key) {
  const bodies = { "/health/live": {status: "ok"}, "/health/ready": {status: "ready"}, "/health/version": {revision: expectedSha}, "/auth/well-known/jwks.json": {keys: [key]} };
  return verifyRotation({ baseUrl: "https://backend.takatak.ca", expectedSha, expectedKid, legacyN: oldKey.n, fetchImpl: async url => ({status: 200, json: async () => bodies[url.pathname]}) });
}
test("equivalent legacy RSA modulus encoding never establishes key rotation", async () => {
  const result = await verify({...oldKey, n: pad(oldKey.n)});
  assert.equal(result[4].ok, false);
});
test("noncanonical public key encoding fails the JWKS check", async () => {
  const result = await verify({...newKey, n: pad(newKey.n)});
  assert.equal(result[3].ok, false);
});
test("fresh canonical RSA key still passes all seven checks", async () => {
  assert.ok((await verify(newKey)).every(result => result.ok));
});
