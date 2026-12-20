"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const script = path.resolve(__dirname, "../scripts/write-build-revision.js");
const sha = "abcdef1234567890abcdef1234567890abcdef12";

function buildManifest(t, sourceCommit) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "takatak-build-revision-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [script], {
    cwd,
    env: { SOURCE_COMMIT: sourceCommit },
    encoding: "utf8",
  });
  assert.ifError(result.error);
  return { result, manifest: path.join(cwd, ".build", "release.json") };
}

test("records the exact lowercase commit used for the image label", t => {
  const { result, manifest } = buildManifest(t, sha);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(fs.readFileSync(manifest, "utf8")), { revision: sha });
});

test("rejects uppercase commit input before writing a mismatched manifest", t => {
  const { result, manifest } = buildManifest(t, sha.toUpperCase());
  assert.equal(result.status, 1);
  assert.match(result.stderr, /40-character lowercase Git SHA/);
  assert.equal(fs.existsSync(manifest), false);
});
