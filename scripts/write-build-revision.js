"use strict";

const fs = require("node:fs");

const revision = process.env.SOURCE_COMMIT;
if (!/^[0-9a-f]{40}$/.test(revision || "")) {
  console.error("SOURCE_COMMIT must be a full 40-character lowercase Git SHA");
  process.exitCode = 1;
} else {
  fs.mkdirSync(".build", { recursive: true });
  fs.writeFileSync(".build/release.json", JSON.stringify({ revision }) + "\n", {
    flag: "wx",
    mode: 0o644,
  });
}
