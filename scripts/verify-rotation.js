"use strict";
// Read-only post-rotation check (docs/KEY-ROTATION.md step 6). It only issues GET
// requests to the URL given in BASE_URL and prints PASS/FAIL lines: no key,
// token or secret is ever read from the environment or printed.
//   BASE_URL=https://<confirmed-host> EXPECTED_SHA=<origin/main sha> EXPECTED_KID=<new kid> \
//     node scripts/verify-rotation.js
const fs = require("node:fs");
const path = require("node:path");
const { createPublicKey } = require("node:crypto");

const LEGACY_KID = "takatak-key";

function legacyModulus() {
  const pem = fs.readFileSync(path.join(__dirname, "..", "keys", "public.pem"), "utf8");
  return createPublicKey(pem).export({ format: "jwk" }).n;
}

async function verifyRotation({ baseUrl, expectedSha, expectedKid, legacyN = legacyModulus(), fetchImpl = fetch }) {
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: Boolean(ok), detail });
  const get = async (route) => {
    const res = await fetchImpl(new URL(route, baseUrl), { redirect: "error" });
    return { status: res.status, body: await res.json().catch(() => null) };
  };

  const live = await get("/health/live").catch(() => ({ status: 0 }));
  check("/health/live returns 200", live.status === 200, "status " + live.status);
  const ready = await get("/health/ready").catch(() => ({ status: 0 }));
  check("/health/ready returns 200", ready.status === 200, "status " + ready.status);

  const version = await get("/health/version").catch(() => ({ status: 0, body: null }));
  const revision = version.body && version.body.revision;
  check("/health/version revision equals EXPECTED_SHA", version.status === 200 && expectedSha && revision === expectedSha,
    "revision " + (revision ? String(revision).slice(0, 12) : "missing"));

  const jwks = await get("/auth/well-known/jwks.json").catch(() => ({ status: 0, body: null }));
  const keys = Array.isArray(jwks.body?.keys) ? jwks.body.keys : [];
  check("JWKS returns 200 with exactly one RS256 key", jwks.status === 200 && keys.length === 1 && keys[0]?.alg === "RS256",
    "status " + jwks.status + ", keys " + keys.length);
  const [key] = keys;
  check("JWKS key is not the legacy public key", key && key.n && key.n !== legacyN, "modulus compared, not printed");
  check("JWKS kid is not the legacy kid", key && key.kid && key.kid !== LEGACY_KID, "kid " + (key && key.kid));
  check("JWKS kid equals EXPECTED_KID", expectedKid && key && key.kid === expectedKid, "kid " + (key && key.kid));
  return results;
}

async function main(env = process.env) {
  if (!env.BASE_URL || !/^https:\/\//.test(env.BASE_URL)) {
    console.error("BASE_URL must be the confirmed https backend URL");
    return 2;
  }
  const results = await verifyRotation({ baseUrl: env.BASE_URL, expectedSha: env.EXPECTED_SHA, expectedKid: env.EXPECTED_KID });
  for (const r of results) console.log((r.ok ? "PASS " : "FAIL ") + r.name + " (" + r.detail + ")");
  console.log("Manual steps still required: old access token rejected (401), refresh and logout, consumers from the inventory.");
  return results.every((r) => r.ok) ? 0 : 1;
}

module.exports = { verifyRotation };
if (require.main === module) main().then((code) => process.exit(code), (e) => { console.error("verify failed:", e.code || e.name); process.exit(2); });
