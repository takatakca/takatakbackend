"use strict";
// Load environment configuration BEFORE loading auth and database modules.
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const db = require("./config/connectDb");
const router = require("./routes/handler");
const { getReleaseRevision } = require("./utils/releaseRevision");

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
// Refresh and logout read the httpOnly sid/refresh_token cookies from req.cookies.
app.use(cookieParser());

// CORS is a browser safeguard, not an authentication mechanism.
// Deployments using other TAKATAK frontends must list those exact origins.
const origins = (process.env.CORS_ORIGINS || "https://takatak.ca,https://www.takatak.ca")
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean);
if (process.env.NODE_ENV !== "production") {
  origins.push("http://localhost:3000", "http://localhost:3001");
}
const allowedOrigins = new Set(origins);
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
  credentials: true,
}));

// Load balancers can probe liveness independently of database readiness.
app.get("/health/live", (_req, res) => res.json({ status: "ok" }));
app.get("/health/ready", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  const ready = await db.ready();
  res.status(ready ? 200 : 503).json({ status: ready ? "ready" : "not_ready" });
});

// Deployment provenance. A missing SHA is reported as null, never fabricated.
app.get("/health/version", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ revision: getReleaseRevision() });
});

app.use("/", (_req, res, next) => {
  if (db.initialized()) return next();
  res.set("Cache-Control", "no-store").status(503).json({ error: "Service initializing" });
}, router);

async function start() {
  let retry, cleanup;
  let stopped = false;
  async function prepare() {
    try {
      await db.initialize();
      if (!stopped) {
        const { purgeExpired } = require("./models/Session");
        cleanup = setInterval(() => purgeExpired().catch(() => console.error("Session cleanup unavailable")), 60000);
        cleanup.unref();
      }
    } catch {
      console.error("PostgreSQL schema unavailable; retrying in 10 seconds");
      if (!stopped) retry = setTimeout(prepare, 10000);
    }
  }
  const port = Number.parseInt(process.env.PORT || "3000", 10);
  const server = app.listen(port, "0.0.0.0", () => {
    console.log(`TAKATAK backend listening on port ${port}`);
  });
  server.once("close", () => { stopped = true; clearTimeout(retry); clearInterval(cleanup); });
  void prepare();
  return server;
}

if (require.main === module) {
  start().catch(err => {
    console.error("Backend startup failed:", err.message);
    process.exitCode = 1;
  });
}

module.exports = { app, start };
