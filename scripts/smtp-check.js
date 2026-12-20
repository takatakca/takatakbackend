"use strict";
// TK-BE-008 SMTP check, owner-run on the runtime that holds the SMTP_* variables.
// Default: validates configuration and does an SMTP connect + TLS + AUTH handshake
// (transport.verify). It sends NO mail. Prints PASS/FAIL only, never a host, user,
// password or address.
// One real delivery requires --send-test and BOTH variables: SMTP_TEST_TO=<test mailbox> and
// SMTP_CONFIRM_SEND=yes. It sends one verification-style mail with a random code
// (the code is not printed). Without both, nothing is sent.
const crypto = require("node:crypto");
const nodemailer = require("nodemailer");
const sendOtpToEmail = require("../utils/sendOtpToEmail");

async function smtpCheck({ env = process.env, createTransport = nodemailer.createTransport, send = sendOtpToEmail, allowDelivery = false } = {}) {
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: Boolean(ok), detail });
  let options;
  try { options = sendOtpToEmail.smtpOptions(env); check("SMTP configuration complete (host, port 465/587/2525, user, password, sender)", true, "ok"); }
  catch { check("SMTP configuration complete (host, port 465/587/2525, user, password, sender)", false, "missing or invalid variable"); return results; }
  let transport;
  try { transport = createTransport(options); await transport.verify(); check("SMTP connect + TLS + AUTH handshake", true, "ok, no mail sent"); }
  catch { check("SMTP connect + TLS + AUTH handshake", false, "handshake failed"); }
  finally { if (transport && typeof transport.close === "function") transport.close(); }
  const to = (env.SMTP_TEST_TO || "").trim();
  if (allowDelivery && results.every((r) => r.ok) && to && env.SMTP_CONFIRM_SEND === "yes") {
    try { await send(to, String(crypto.randomInt(0, 1000000)).padStart(6, "0")); check("one test delivery accepted by the SMTP server", true, "sent once; owner confirms receipt in the mailbox"); }
    catch { check("one test delivery accepted by the SMTP server", false, "send failed"); }
  } else check("test delivery", true, "skipped (needs explicit --send-test and both SMTP variables)");
  return results;
}

if (require.main === module) smtpCheck({ allowDelivery: process.argv.includes("--send-test") }).then((results) => {
  for (const r of results) console.log((r.ok ? "PASS " : "FAIL ") + r.name + " - " + r.detail);
  if (results.some((r) => !r.ok)) process.exitCode = 2;
}).catch(() => { console.error("SMTP check unavailable"); process.exitCode = 1; });
module.exports = { smtpCheck };
