"use strict";
// The real nodemailer library talking to a loopback SMTP stub with the options
// sendOtpToEmail builds. No mail leaves this process; no provider is contacted.
const test = require("node:test");
const assert = require("node:assert/strict");
const net = require("node:net");
const tls = require("node:tls");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const nodemailer = require("nodemailer");
const sendOtpToEmail = require("../utils/sendOtpToEmail");
const { smtpCheck } = require("../scripts/smtp-check");

// Throwaway certificate, generated per run and deleted afterwards.
function certificate(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "takatak-smtp-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const key = path.join(dir, "key.pem"), cert = path.join(dir, "cert.pem");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost",
    "-addext", "subjectAltName=DNS:localhost", "-keyout", key, "-out", cert], { stdio: "ignore" });
  return { key: fs.readFileSync(key), cert: fs.readFileSync(cert) };
}

async function smtpStub(t, { key, cert }, mode) {
  const stub = { commands: [], message: "" };
  const sockets = new Set();
  function session(socket, secure, greet) {
    sockets.add(socket);
    let buffer = "", body = null;
    const say = line => socket.write(line + "\r\n");
    function onData(chunk) {
      buffer += chunk;
      for (let end = buffer.indexOf("\r\n"); end >= 0; end = buffer.indexOf("\r\n")) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (body !== null) {
          if (line !== ".") { body.push(line); continue; }
          stub.message = body.join("\n");
          body = null;
          say("250 queued");
          continue;
        }
        const verb = line.split(" ")[0].toUpperCase();
        stub.commands.push({ verb, secure, line });
        if (verb === "EHLO") {
          say("250-localhost");
          if (!secure && mode === "starttls") say("250-STARTTLS");
          say("250 AUTH PLAIN");
        } else if (verb === "STARTTLS" && mode === "starttls") {
          socket.removeListener("data", onData);
          say("220 ready");
          session(new tls.TLSSocket(socket, { isServer: true, key, cert }), true, false);
          return;
        } else if (verb === "AUTH") say("235 accepted");
        else if (verb === "DATA") { body = []; say("354 send"); }
        else if (verb === "QUIT") { say("221 bye"); socket.end(); }
        else if (verb === "MAIL" || verb === "RCPT") say("250 ok");
        else say("502 unsupported");
      }
    }
    socket.on("data", onData);
    socket.on("error", () => {});
    if (greet) say("220 localhost ESMTP");
  }
  const server = mode === "implicit"
    ? tls.createServer({ key, cert }, socket => session(socket, true, true))
    : net.createServer(socket => session(socket, false, true));
  server.on("tlsClientError", () => {});
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { for (const socket of sockets) socket.destroy(); server.close(); });
  stub.port = server.address().port;
  return stub;
}

// Keep every option sendOtpToEmail chose; only redirect the connection to the stub.
function pointAt(t, stub, ca) {
  const create = nodemailer.createTransport;
  t.mock.method(nodemailer, "createTransport", options => create.call(nodemailer, {
    ...options, host: "127.0.0.1", port: stub.port,
    tls: { ...options.tls, servername: "localhost", ...(ca ? { ca } : {}) },
  }));
}

function smtpEnv(t, port) {
  const values = { SMTP_HOST: "smtp.example.test", SMTP_PORT: String(port), SMTP_USER: "stub-user",
    SMTP_PASSWORD: "stub-only", SENDER_EMAIL: "service@example.test" };
  const before = Object.keys(values).map(name => [name, process.env[name]]);
  Object.assign(process.env, values);
  t.after(() => {
    for (const [name, value] of before) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
}

const envelope = ["AUTH", "MAIL", "RCPT", "DATA"];

for (const [mode, port] of [["implicit", 465], ["starttls", 587]]) {
  test("SMTP OTP is delivered to the stub over " + mode + " TLS only", async t => {
    const pair = certificate(t);
    const stub = await smtpStub(t, pair, mode);
    smtpEnv(t, port);
    pointAt(t, stub, pair.cert);
    await sendOtpToEmail("customer@example.test", "135790");
    const used = stub.commands.filter(entry => envelope.includes(entry.verb));
    assert.deepEqual(used.map(entry => entry.verb), envelope);
    assert.ok(used.every(entry => entry.secure), "credentials and recipient never travel in clear");
    assert.ok(used[2].line.includes("<customer@example.test>"));
    assert.match(stub.message, /Your verification code is: 135790/);
  });
}

test("smtp-check authenticates over TLS and sends no mail", async t => {
  const pair = certificate(t);
  const stub = await smtpStub(t, pair, "starttls");
  smtpEnv(t, 587);
  pointAt(t, stub, pair.cert);
  const results = await smtpCheck();
  assert.ok(results.every(result => result.ok), JSON.stringify(results));
  assert.ok(stub.commands.some(entry => entry.verb === "AUTH" && entry.secure));
  assert.deepEqual(stub.commands.filter(entry => ["MAIL", "RCPT", "DATA"].includes(entry.verb)), []);
});

test("SMTP OTP refuses a server without STARTTLS before sending credentials", async t => {
  t.mock.method(console, "error", () => {});
  const stub = await smtpStub(t, certificate(t), "plain");
  smtpEnv(t, 587);
  pointAt(t, stub);
  await assert.rejects(sendOtpToEmail("customer@example.test", "135790"), /Failed to send OTP email/);
  assert.ok(stub.commands.length > 0);
  assert.deepEqual(stub.commands.filter(entry => envelope.includes(entry.verb)), []);
});

test("SMTP OTP refuses an untrusted server certificate", async t => {
  t.mock.method(console, "error", () => {});
  const stub = await smtpStub(t, certificate(t), "implicit");
  smtpEnv(t, 465);
  pointAt(t, stub);
  await assert.rejects(sendOtpToEmail("customer@example.test", "135790"), /Failed to send OTP email/);
  assert.deepEqual(stub.commands, []);
});
