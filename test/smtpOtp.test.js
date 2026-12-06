"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const nodemailer = require("nodemailer");
const send = require("../utils/sendOtpToEmail");
const env = { SMTP_HOST: "smtp.example.test", SMTP_USER: "user", SMTP_PASSWORD: "ci-only", SENDER_EMAIL: "sender@example.test" };
test("SMTP requires TLS for submission and validates certificates", () => {
  const starttls = send.smtpOptions(env);
  assert.equal(starttls.port, 587);
  assert.equal(starttls.requireTLS, true);
  assert.equal(starttls.tls.rejectUnauthorized, true);
  assert.equal(starttls.tls.minVersion, "TLSv1.2");
  assert.equal(send.smtpOptions({...env, SMTP_PORT:"465"}).secure, true);
  assert.throws(() => send.smtpOptions({...env, SMTP_PORT:"25"}), /not configured/);
  assert.throws(() => send.smtpOptions({SENDGRID_API_KEY:"unused"}), /not configured/);
});
test("OTP uses SMTP only, closes transport and sanitizes delivery errors", async t => {
  const before = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  Object.assign(process.env, env);
  t.after(() => { for (const [k,v] of Object.entries(before)) { if(v === undefined) delete process.env[k]; else process.env[k]=v; } });
  let closed = 0;
  let calls = 0;
  t.mock.method(nodemailer, "createTransport", options => {
    assert.equal(options.host, env.SMTP_HOST);
    return { async sendMail(msg) { calls++; assert.equal(msg.to, "recipient@example.test"); assert.match(msg.text, /123456/); throw new Error("private provider detail"); }, close(){closed++;} };
  });
  await assert.rejects(send("recipient@example.test","123456"), {message:"Failed to send OTP email"});
  assert.equal(calls,1);
  assert.equal(closed,1);
});
