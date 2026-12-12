"use strict";
// Live refresh/logout check (docs/LIVE-AUTH-TEST-PROTOCOL.md). Owner-run, with ONE controlled
// account whose mailbox the owner reads. Prints PASS/FAIL and HTTP status codes only: no token,
// cookie, OTP or email address is ever printed or written to disk.
//   BASE_URL=https://backend.takatak.ca LIVE_TEST_EMAIL=<controlled account> LIVE_AUTH_CONFIRM_SEND=yes node scripts/live-auth-check.js --send-otp
// OTP delivery requires Matt's explicit approval for this controlled account and both explicit CLI/env opt-ins.
const readline = require("node:readline");
const { Writable } = require("node:stream");

function cookiesFrom(res) {
  const raw = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  const jar = {};
  for (const line of raw) {
    const [pair] = line.split(";");
    const i = pair.indexOf("=");
    if (i > 0) jar[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  }
  return jar;
}
const cookieHeader = (jar) => Object.entries(jar).filter(([, v]) => v).map(([k, v]) => k + "=" + v).join("; ");

function hasOtpOptIn(argv = process.argv, env = process.env) {
  return Array.isArray(argv) && argv.includes("--send-otp") && env.LIVE_AUTH_CONFIRM_SEND === "yes";
}

async function liveAuthTest({ baseUrl, email, readOtp, fetchImpl = fetch, allowOtp = false }) {
  if (allowOtp !== true) throw new Error("Explicit OTP send opt-in required");
  const target = new URL(baseUrl);
  if (target.origin !== "https://backend.takatak.ca" || target.pathname !== "/" || target.search || target.hash || target.username || target.password) {
    throw new Error("Only the approved production HTTPS origin is allowed");
  }
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: Boolean(ok), detail });
  const call = async (method, route, { body, jar, token } = {}) => {
    const headers = { "content-type": "application/json" };
    if (jar) headers.cookie = cookieHeader(jar);
    if (token) headers.authorization = "Bearer " + token;
    const res = await fetchImpl(new URL(route, baseUrl), { method, headers, redirect: "error", body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, body: await res.json().catch(() => null), jar: cookiesFrom(res) };
  };

  const login = await call("POST", "/auth/login", { body: { email } });
  check("login sends a code (200)", login.status === 200, "status " + login.status);
  if (login.status !== 200) return results;
  const otp = await readOtp();
  if (!/^\d{6}$/.test(otp)) { check("valid OTP input", false, "invalid or unavailable input"); return results; }
  const verified = await call("POST", "/auth/verify-otp", { body: { email, otp } });
  const token1 = verified.body && verified.body.token;
  let jar = verified.jar;
  check("verify-otp 200 with access token, sid and refresh cookie",
    verified.status === 200 && token1 && jar.sid && jar.refresh_token, "status " + verified.status);
  if (!(verified.status === 200 && token1 && jar.sid && jar.refresh_token)) return results;

  const oldJar = { ...jar };
  const refreshed = await call("POST", "/auth/refresh", { jar });
  const token2 = refreshed.body && (refreshed.body.token || refreshed.body.accessToken);
  check("refresh 200 with a new access token", refreshed.status === 200 && token2 && token2 !== token1, "status " + refreshed.status);
  const rotated = Object.keys(refreshed.jar).includes("refresh_token") && refreshed.jar.refresh_token !== oldJar.refresh_token;
  check("refresh cookie rotated", rotated, rotated ? "rotated" : "not rotated");
  jar = { ...jar, ...refreshed.jar };

  const replay = await call("POST", "/auth/refresh", { jar: oldJar });
  check("replaying the old refresh cookie is refused (401)", rotated && replay.status === 401, "status " + replay.status);

  const sessions = await call("GET", "/user/sessions", { token: token2 || token1 });
  check("GET /user/sessions 200", sessions.status === 200, "status " + sessions.status);

  const out = await call("POST", "/auth/logout", { token: token2 || token1, jar });
  check("logout 200", out.status === 200, "status " + out.status);
  const after = await call("POST", "/auth/refresh", { jar });
  check("refresh after logout is refused (401)", after.status === 401, "status " + after.status);
  const stale = await call("GET", "/user/dashboard", { token: token2 || token1 });
  check("old access token after logout is refused (401)", stale.status === 401, "status " + stale.status);
  return results;
}

if (require.main === module) {
  const { BASE_URL, LIVE_TEST_EMAIL } = process.env;
  if (!hasOtpOptIn()) {
    console.error("OTP sending is disabled; requires --send-otp and LIVE_AUTH_CONFIRM_SEND=yes after explicit Matt approval");
    process.exitCode = 2;
  } else if (!BASE_URL || !LIVE_TEST_EMAIL) {
    console.error("BASE_URL and LIVE_TEST_EMAIL are required");
    process.exitCode = 1;
  } else if (!process.stdin.isTTY || !process.stderr.isTTY) {
    console.error("Interactive terminal required");
    process.exitCode = 1;
  } else {
    const readOtp = () => new Promise((resolve) => {
      if (!process.stdin.isTTY || !process.stderr.isTTY) { resolve(""); return; }
      process.stderr.write("6-digit code sent to the controlled mailbox (hidden): ");
      const muted = new Writable({ write(_chunk, _encoding, callback) { callback(); } });
      const rl = readline.createInterface({ input: process.stdin, output: muted, terminal: true });
      rl.question("", (a) => { rl.close(); process.stderr.write("\n"); resolve(a.trim()); });
    });
    liveAuthTest({ baseUrl: BASE_URL, email: LIVE_TEST_EMAIL, readOtp, allowOtp: true }).then((results) => {
      for (const r of results) console.log((r.ok ? "PASS " : "FAIL ") + r.name + " - " + r.detail);
      if (results.some((r) => !r.ok)) process.exitCode = 2;
    }).catch(() => { console.error("Live auth test unavailable"); process.exitCode = 1; });
  }
}
module.exports = { liveAuthTest, hasOtpOptIn };
