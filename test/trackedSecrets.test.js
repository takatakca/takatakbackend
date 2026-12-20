"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { inspectTrackedFile } = require("../scripts/check-tracked-secrets");

test("fails for keys/private.pem with any content", () => {
  assert.deepEqual(inspectTrackedFile("keys/private.pem", "not the original key"),
    ["Tracked private key path is forbidden"]);
  const pem = ["-----BEGIN" + " RSA PRIVATE KEY-----", "invalid-test", "-----END RSA PRIVATE KEY-----"].join("\n");
  assert.deepEqual(inspectTrackedFile("keys/private.pem", pem),
    ["Tracked private key path is forbidden"]);
  assert.ok(inspectTrackedFile("keys/other.pem", pem).length > 0);
});

test("blocks tracked .env files and binary key containers, allows templates", () => {
  assert.deepEqual(inspectTrackedFile(".env", "FOO=bar"),
    ["Tracked environment configuration is forbidden"]);
  assert.deepEqual(inspectTrackedFile("deploy/.env.production", "FOO=bar"),
    ["Tracked environment configuration is forbidden"]);
  assert.deepEqual(inspectTrackedFile("deploy/.env.example", "FOO=placeholder"), []);
  assert.deepEqual(inspectTrackedFile("backup.p12", Buffer.from("test")),
    ["Tracked binary private-key container is forbidden"]);
  assert.deepEqual(inspectTrackedFile("keys/public.pem", "public material"), []);
});

test("blocks recognizable live token forms without displaying their values", () => {
  const sample = "ghp_" + "x".repeat(40);
  const findings = inspectTrackedFile("config/settings.js", sample);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].includes(sample), false);
  assert.deepEqual(inspectTrackedFile("code/index.js", "const auth = process.env.TOKEN;"), []);
});

test("blocks base64 PEM headers in templates and manifests without exposing the value", () => {
  for (const kind of ["", "RSA ", "OPENSSH ", "ENCRYPTED "]) {
    const header = "-----BEGIN " + kind + "PRIVATE KEY-----";
    const encoded = Buffer.from(header + "\ninvalid-test").toString("base64");
    const matches = inspectTrackedFile("deploy/.env.example", "JWT_PRIVATE_KEY=" + encoded);
    assert.deepEqual(matches, ["Private-key PEM material is forbidden"]);
    const wrapped = encoded.match(/.{1,20}/g).join("\n");
    assert.deepEqual(inspectTrackedFile("manifest.yml", wrapped), matches);
  }
  const publicHeader = "-----BEGIN " + "PUBLIC KEY-----";
  assert.deepEqual(inspectTrackedFile("deploy.txt", Buffer.from(publicHeader).toString("base64")), []);
});
