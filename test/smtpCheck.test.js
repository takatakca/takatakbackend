"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { smtpCheck } = require("../scripts/smtp-check");

const env = { SMTP_HOST: "smtp.example.test", SMTP_PORT: "587", SMTP_USER: "u", SMTP_PASSWORD: "p", SENDER_EMAIL: "a@example.test" };
const okTransport = () => ({ verify: async () => true, close() {} });

test("without a confirmed test address nothing is sent", async () => {
  let sent = 0;
  const r = await smtpCheck({ env, createTransport: okTransport, send: async () => { sent++; } });
  assert.equal(sent, 0); assert.ok(r.every((x) => x.ok));
  const r2 = await smtpCheck({ env: { ...env, SMTP_TEST_TO: "t@example.test" }, createTransport: okTransport, send: async () => { sent++; } });
  assert.equal(sent, 0); assert.ok(r2.every((x) => x.ok));
});

test("exactly one send with both variables, and nothing sensitive in the report", async () => {
  const calls = [];
  const r = await smtpCheck({ allowDelivery: true, env: { ...env, SMTP_TEST_TO: "t@example.test", SMTP_CONFIRM_SEND: "yes" }, createTransport: okTransport, send: async (to, code) => calls.push([to, code]) });
  assert.equal(calls.length, 1); assert.match(calls[0][1], /^\d{6}$/);
  const text = JSON.stringify(r);
  for (const s of ["smtp.example.test", "t@example.test", "a@example.test", calls[0][1]]) assert.ok(!text.includes(s));
});

test("missing configuration and failed handshake are reported as FAIL", async () => {
  assert.ok((await smtpCheck({ env: {}, createTransport: okTransport })).some((x) => !x.ok));
  const bad = () => ({ verify: async () => { throw new Error("x"); }, close() {} });
  assert.ok((await smtpCheck({ env, createTransport: bad })).some((x) => !x.ok));
});

test("inherited flags alone never send", async()=>{let sent=0; await smtpCheck({env:{...env,SMTP_TEST_TO:"t@example.test",SMTP_CONFIRM_SEND:"yes"},createTransport:okTransport,send:async()=>{sent++;}}); assert.equal(sent,0);});
