"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { generateKeyPairSync } = require("node:crypto");
const { verifyRotation } = require("../scripts/verify-rotation");

// Entirely synthetic keys and responses; no network, environment secrets or database.
const origin = "https://backend.takatak.ca";
const expectedSha = "a".repeat(40);
const expectedKid = "fixture-new";
const jwk = (bits) => ({ ...generateKeyPairSync("rsa", { modulusLength: bits }).publicKey.export({ format: "jwk" }), kid: expectedKid, alg: "RS256", use: "sig" });
const good = jwk(2048);
const legacyN = jwk(2048).n;
const weak = jwk(1024);
const routes = ["/health/live", "/health/ready", "/health/version", "/auth/well-known/jwks.json"];
const valid = [{status: 200, body: {status: "ok"}}, {status: 200, body: {status: "ready"}}, {status: 200, body: {revision: expectedSha}}, {status: 200, body: {keys: [good]}}];
async function run(overrides = {}) {
  const requests = [];
  const results = await verifyRotation({baseUrl: origin, expectedSha, expectedKid, legacyN, fetchImpl: async (url, options) => {
    assert.equal(url.origin, origin);
    assert.equal(options.method ?? "GET", "GET");
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
    assert.ok(options.signal instanceof AbortSignal);
    requests.push(url.pathname);
    const response = Object.hasOwn(overrides, url.pathname) ? overrides[url.pathname] : valid[routes.indexOf(url.pathname)];
    if (response instanceof Error) throw response;
    return {status: response.status, json: async () => {
      if (response.invalidJson) throw new SyntaxError("fixture invalid JSON");
      return response.body;
    }};
  }});
  assert.deepEqual(requests, routes);
  assert.equal(results.length, 7);
  assert.ok(results.every(({detail}) => !String(detail).includes(good.n) && !String(detail).includes(legacyN)));
  return results;
}
const jwks = (keys, status = 200) => ({"/auth/well-known/jwks.json": {status, body: {keys}}});
const failAt = async (overrides, checkIndex) => assert.equal((await run(overrides))[checkIndex].ok, false);

test("exact SHA and valid synthetic rotation: seven checks, only four uncached GETs", async () => {
  assert.ok((await run()).every(({ok}) => ok));
});
test("HTTP 200 non-JSON health is not healthy", async () => {
  await failAt({"/health/live": {status: 200, invalidJson: true}}, 0);
  await failAt({"/health/ready": {status: 200, invalidJson: true}}, 1);
});
test("readiness transport failure and version proxy HTML fail closed", async () => {
  await failAt({"/health/ready": new Error("fixture network unavailable")}, 1);
  await failAt({"/health/version": {status: 503, invalidJson: true}}, 2);
});
test("JWKS rejects an empty, duplicate or non-array key collection", async () => {
  for (const keys of [[], [good, good], {first: good}]) await failAt(jwks(keys), 3);
});
test("JWKS rejects weak RSA and incorrect key algorithm, type or use", async () => {
  for (const key of [weak, {...good, alg: "HS256"}, {...good, kty: "EC"}, {...good, use: "enc"}]) await failAt(jwks([key]), 3);
});
test("JWKS rejects any private-key field even when its value is empty", async () => {
  for (const field of ["d", "p", "q", "dp", "dq", "qi", "oth"]) for (const value of ["", "fixture"]) await failAt(jwks([{...good, [field]: value}]), 3);
});
test("JWKS HTTP error and unparseable response cannot establish rotation", async () => {
  await failAt(jwks([good], 503), 3);
  await failAt({"/auth/well-known/jwks.json": {status: 200, invalidJson: true}}, 3);
});
test("one old modulus with a renamed kid still fails rotation", async () => {
  await failAt(jwks([{...good, n: legacyN}]), 4);
});
test("fresh key with wrong kid fails independently", async () => {
  await failAt(jwks([{...good, kid: "fixture-other"}]), 6);
});
