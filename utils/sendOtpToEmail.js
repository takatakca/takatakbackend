"use strict";
const nodemailer = require("nodemailer");

function smtpOptions(env = process.env) {
  const host = (env.SMTP_HOST || "").trim();
  const port = Number(env.SMTP_PORT || "587");
  const from = (env.SENDER_EMAIL || "").trim();
  if (!host || !from || !env.SMTP_USER || !env.SMTP_PASSWORD ||
      ![465, 587, 2525].includes(port)) {
    throw new Error("SMTP OTP email is not configured");
  }
  return {
    host, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    logger: false, debug: false,
  };
}

async function sendOtpToEmail(email, otp) {
  if (!email || !otp) throw new Error("Missing email or OTP");
  const options = smtpOptions();
  let transport;
  try {
    transport = nodemailer.createTransport(options);
    await transport.sendMail({
      to: email,
      from: { name: "Takatak Team", address: process.env.SENDER_EMAIL.trim() },
      subject: "TAKATAK verification code",
      text: `Your verification code is: ${otp}. It expires in 5 minutes.\n\nNever share this code; TAKATAK staff will not ask for it.`,
      disableFileAccess: true, disableUrlAccess: true,
    });
  } catch {
    console.error("SMTP OTP delivery failed");
    throw new Error("Failed to send OTP email");
  } finally {
    if (transport && typeof transport.close === "function") transport.close();
  }
}

module.exports = sendOtpToEmail;
module.exports.smtpOptions = smtpOptions;
