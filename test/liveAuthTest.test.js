"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { liveAuthTest, hasOtpOptIn } = require("../scripts/live-auth-check");

function fakeServer() {
  let current = "r1", sessionAlive = false;
  return async (url, init) => {
    const route = new URL(url).pathname, h = (c) => ({ getSetCookie: () => c });
    const json = (status, body, cookies = []) => ({ status, headers: h(cookies), json: async () => body });
    const cookie = String(init.headers.cookie || "");
    if (route === "/auth/login") return json(200, { message: "OTP sent to your email" });
    if (route === "/auth/verify-otp") { sessionAlive = true; return json(200, { token: "a1" }, ["sid=s1; Path=/", "refresh_token=r1; Path=/"]); }
    if (route === "/auth/refresh") {
      if (!sessionAlive || !cookie.includes("refresh_token=" + current)) return json(401, {});
      current = "r2"; return json(200, { token: "a2" }, ["refresh_token=r2; Path=/"]);
    }
    if (route === "/user/sessions") return json(200, []);
    if (route === "/auth/logout") { sessionAlive = false; return json(200, { ok: true }); }
    if (route === "/user/dashboard") return json(sessionAlive ? 200 : 401, {});
    return json(200, {});
  };
}

test("live auth protocol passes against a well-behaved server and prints nothing sensitive", async () => {
  const results = await liveAuthTest({ allowOtp: true, baseUrl: "https://backend.takatak.ca", email: "c@x.test", readOtp: async () => "123456", fetchImpl: fakeServer() });
  assert.ok(results.every((r) => r.ok), JSON.stringify(results.filter((r) => !r.ok)));
  const text = JSON.stringify(results);
  for (const secret of ["a1", "a2", "r1", "r2", "123456", "c@x.test"]) assert.ok(!text.includes('"' + secret) && !text.includes(secret + '"'));
});

test("a server that does not rotate or revoke fails the check", async () => {
  const bad = async (url) => {
    const route = new URL(url).pathname, h = (c) => ({ getSetCookie: () => c });
    const json = (status, body, c = []) => ({ status, headers: h(c), json: async () => body });
    if (route === "/auth/verify-otp") return json(200, { token: "a1" }, ["sid=s1", "refresh_token=r1"]);
    if (route === "/auth/refresh") return json(200, { token: "a2" }, ["refresh_token=r1"]);
    return json(200, {});
  };
  const results = await liveAuthTest({ allowOtp: true, baseUrl: "https://backend.takatak.ca", email: "c@x.test", readOtp: async () => "123456", fetchImpl: bad });
  const byName = new Map(results.map(r => [r.name, r.ok]));
  assert.equal(byName.get("verify-otp 200 with access token, sid and refresh cookie"), true);
  assert.equal(byName.get("refresh 200 with a new access token"), true);
  assert.equal(byName.get("refresh cookie rotated"), false);
  assert.equal(byName.get("replaying the old refresh cookie is refused (401)"), false);
  assert.equal(byName.get("logout 200"), true);
  assert.equal(byName.get("refresh after logout is refused (401)"), false);
  assert.equal(byName.get("old access token after logout is refused (401)"), false);
});

test("HTTP target is rejected before any request", async () => { await assert.rejects(liveAuthTest({allowOtp:true,baseUrl:"http://backend.takatak.ca",fetchImpl:async()=>assert.fail("network")}), /approved production HTTPS origin/); });
test("non-production HTTPS target is rejected before any request", async () => { await assert.rejects(liveAuthTest({allowOtp:true,baseUrl:"https://x.test",fetchImpl:async()=>assert.fail("network")}), /approved production HTTPS origin/); });
test("unchanged token and accepted stale token fail independently", async () => { const server=fakeServer(); const results=await liveAuthTest({allowOtp:true,baseUrl:"https://backend.takatak.ca",email:"c@x.test",readOtp:async()=>"123456",fetchImpl:async(url,init)=>{const res=await server(url,init); const path=new URL(url).pathname; if(path==="/auth/refresh" && res.status===200) res.json=async()=>({token:"a1"}); if(path==="/user/dashboard") res.status=200; return res;}}); assert.ok(results.some(r=>r.name.includes("new access token")&&!r.ok)); assert.ok(results.some(r=>r.name.includes("old access token")&&!r.ok)); });


test("OTP sending requires both explicit CLI and environment opt-ins", () => {
  assert.equal(hasOtpOptIn(["node", "script"], { LIVE_AUTH_CONFIRM_SEND: "yes" }), false);
  assert.equal(hasOtpOptIn(["node", "script", "--send-otp"], {}), false);
  assert.equal(hasOtpOptIn(["node", "script", "--send-otp"], { LIVE_AUTH_CONFIRM_SEND: "yes" }), true);
  assert.equal(hasOtpOptIn(["node", "script", "--send-otp"], { LIVE_AUTH_CONFIRM_SEND: "YES" }), false);
});


test("direct module use refuses to send OTP without explicit allowOtp", async () => {
  await assert.rejects(liveAuthTest({baseUrl:"https://backend.takatak.ca",email:"c@x.test",readOtp:async()=>"123456",fetchImpl:async()=>assert.fail("network")}), /Explicit OTP send opt-in required/);
});
