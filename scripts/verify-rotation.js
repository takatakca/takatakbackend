"use strict";
// Read-only post-rotation check (docs/KEY-ROTATION.md step 6). It only issues GET
// requests to the URL given in BASE_URL and prints PASS/FAIL lines: no key,
// token or secret is ever read from the environment or printed.
//   BASE_URL=https://<confirmed-host> EXPECTED_SHA=<origin/main sha> EXPECTED_KID=<new kid> \
//     node scripts/verify-rotation.js
const fs = require("node:fs");
const path = require("node:path");
const { createPublicKey } = require("node:crypto");

const BACKEND = "https://backend.takatak.ca";
const LEGACY_KID = "takatak-key";

function legacyModulus() {
  const pem = fs.readFileSync(path.join(__dirname, "..", "keys", "public.pem"), "utf8");
  return createPublicKey(pem).export({ format: "jwk" }).n;
}

async function verifyRotation({ baseUrl, expectedSha, expectedKid, legacyN = legacyModulus(), fetchImpl = fetch }) {
  if (baseUrl !== BACKEND && baseUrl !== BACKEND + "/") {
    throw new Error("Only the confirmed production origin is supported");
  }
  if (!/^[a-f0-9]{40}$/.test(expectedSha || "") ||
      typeof expectedKid !== "string" || !expectedKid.trim() || expectedKid !== expectedKid.trim()) {
    throw new Error("A full 40-character lowercase SHA and a nonblank expected KID are required");
  }
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: Boolean(ok), detail });
  const get = async (route) => {
    const res = await fetchImpl(new URL(route, baseUrl), { redirect: "error", signal: AbortSignal.timeout(15000), cache: "no-store" });
    return { status: res.status, body: await res.json().catch(() => null) };
  };

  const live = await get("/health/live").catch(() => ({ status: 0 }));
  check("/health/live returns 200", live.status === 200 && live.body?.status === "ok", "status " + live.status);
  const ready = await get("/health/ready").catch(() => ({ status: 0 }));
  check("/health/ready returns 200", ready.status === 200 && ready.body?.status === "ready", "status " + ready.status);

  const version = await get("/health/version").catch(() => ({ status: 0, body: null }));
  const revision = version.body && version.body.revision;
  check("/health/version revision equals EXPECTED_SHA", version.status === 200 && expectedSha && revision === expectedSha,
    "revision " + (/^[0-9a-f]{40}$/i.test(revision) ? revision.slice(0, 12) : "missing or invalid"));

  const jwks = await get("/auth/well-known/jwks.json").catch(() => ({ status: 0, body: null }));
  const keys = Array.isArray(jwks.body?.keys) ? jwks.body.keys : [];
  const [key] = keys;
  let validPublicKey = false;
  let canonicalModulus = null;
  if (key?.alg === "RS256" && key.kty === "RSA" && key.use === "sig" &&
      !["d", "p", "q", "dp", "dq", "qi", "oth"].some(field => field in key)) {
    try {
      const publicKey = createPublicKey({ key, format: "jwk" });
      const canonicalKey = publicKey.export({ format: "jwk" });
      canonicalModulus = canonicalKey.n;
      // Compare key material, not the caller-controlled text encoding.
      validPublicKey = publicKey.asymmetricKeyDetails.modulusLength >= 2048 &&
        key.n === canonicalKey.n && key.e === canonicalKey.e;
    } catch { /* malformed key */ }
  }
  check("JWKS returns 200 with exactly one RS256 key", jwks.status === 200 && keys.length === 1 && validPublicKey,
    "status " + jwks.status + ", keys " + keys.length);
  check("JWKS key is not the legacy public key", canonicalModulus && canonicalModulus !== legacyN, "modulus compared, not printed");
  check("JWKS kid is not the legacy kid", key && key.kid && key.kid !== LEGACY_KID, "identifier compared");
  check("JWKS kid equals EXPECTED_KID", expectedKid && key && key.kid === expectedKid, "identifier compared");
  return results;
}

async function main(env = process.env) {
  if (![BACKEND, BACKEND + "/"].includes(env.BASE_URL) || !/^[a-f0-9]{40}$/.test(env.EXPECTED_SHA) || !env.EXPECTED_KID?.trim()) {
    console.error("Set the production BASE_URL, full EXPECTED_SHA and EXPECTED_KID");
    return 2;
  }
  const results = await verifyRotation({ baseUrl: env.BASE_URL, expectedSha: env.EXPECTED_SHA, expectedKid: env.EXPECTED_KID });
  for (const r of results) console.log((r.ok ? "PASS " : "FAIL ") + r.name + " (" + r.detail + ")");
  console.log("Manual steps still required: old access token rejected (401), refresh and logout, consumers from the inventory.");
  return results.every((r) => r.ok) ? 0 : 1;
}

module.exports = { verifyRotation };
if (require.main === module) main().then((code) => process.exit(code), (e) => { console.error("verify failed:", e.code || e.name); process.exit(2); });
