"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { getReleaseRevision, readBuildRevision } = require("../utils/releaseRevision");
const { app } = require("../index");

function makeRoot(t, manifestText) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "takatak-revision-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  if (manifestText !== undefined) {
    fs.mkdirSync(path.join(root, ".build"), { recursive: true });
    fs.writeFileSync(path.join(root, ".build", "release.json"), manifestText);
  }
  return root;
}

const sha = "a".repeat(40);
const otherSha = "b".repeat(40);

test("release revision never guesses or exposes arbitrary environment strings", () => {
  assert.equal(getReleaseRevision({}), null);
  assert.equal(getReleaseRevision({ RELEASE_SHA: "main" }), null);
  assert.equal(getReleaseRevision({ RELEASE_SHA: "secret-value" }), null);
  assert.equal(getReleaseRevision({ RELEASE_SHA: sha.toUpperCase() }), sha);
  assert.equal(getReleaseRevision({ SOURCE_COMMIT: sha }), sha);
  assert.equal(getReleaseRevision({ RENDER_GIT_COMMIT: sha }), sha);
  assert.equal(getReleaseRevision({ GIT_COMMIT_SHA: sha }), sha);
  assert.equal(getReleaseRevision({ RELEASE_SHA: "untrusted", RENDER_GIT_COMMIT: sha }), sha);
});

test("production revision comes only from a valid immutable build manifest", t => {
  const root = makeRoot(t, JSON.stringify({ revision: sha }));
  assert.equal(readBuildRevision(root), sha);
  assert.equal(getReleaseRevision({
    NODE_ENV: "production",
    SOURCE_COMMIT: sha,
    RELEASE_SHA: otherSha,
    RENDER_GIT_COMMIT: otherSha,
  }, root), sha);

  const missingRoot = makeRoot(t);
  assert.equal(getReleaseRevision({ NODE_ENV: "production", RELEASE_SHA: sha }, missingRoot), null);

  const malformedRoot = makeRoot(t, "{not-json");
  assert.equal(readBuildRevision(malformedRoot), null);
  assert.equal(getReleaseRevision({ NODE_ENV: "production", RELEASE_SHA: sha }, malformedRoot), null);

  const invalidRoot = makeRoot(t, JSON.stringify({ revision: "not-a-sha" }));
  assert.equal(getReleaseRevision({ NODE_ENV: "production", SOURCE_COMMIT: sha }, invalidRoot), null);
});

test("health/version returns the selected revision with no-store", async t => {
  const old = process.env.RELEASE_SHA;
  const oldRender = process.env.RENDER_GIT_COMMIT;
  const oldGit = process.env.GIT_COMMIT_SHA;
  const oldNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "test";
  process.env.RELEASE_SHA = sha;
  delete process.env.RENDER_GIT_COMMIT;
  delete process.env.GIT_COMMIT_SHA;

  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(async () => {
    if (old === undefined) delete process.env.RELEASE_SHA;
    else process.env.RELEASE_SHA = old;
    if (oldRender === undefined) delete process.env.RENDER_GIT_COMMIT;
    else process.env.RENDER_GIT_COMMIT = oldRender;
    if (oldGit === undefined) delete process.env.GIT_COMMIT_SHA;
    else process.env.GIT_COMMIT_SHA = oldGit;
    if (oldNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = oldNodeEnv;
    await new Promise(resolve => server.close(resolve));
  });

  const base = "http://127.0.0.1:" + server.address().port;
  const result = await fetch(base + "/health/version");
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("cache-control"), "no-store");
  assert.deepEqual(await result.json(), { revision: getReleaseRevision() });

  process.env.RELEASE_SHA = "unknown";
  const missing = await fetch(base + "/health/version");
  assert.deepEqual(await missing.json(), { revision: getReleaseRevision() });
});
