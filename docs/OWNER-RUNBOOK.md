# Owner runbook: everything left to reach "100% verified live"

One page, in order. Every command is read-only or sends nothing unless stated. Nothing here prints a key, token, password, hash, address or phone; never paste secrets into git or chat. No account reset without Matt's explicit yes for that exact account.

| # | Step | Command (run where the variables live) | Evidence to record (status/count only) | Closes |
|---|---|---|---|---|
| 1 | Public health + JWKS (no account) | `BASE_URL=https://backend.takatak.ca EXPECTED_SHA=$(git rev-parse origin/main) node scripts/verify-rotation.js` | PASS lines; `/health/version` = main SHA (set Coolify `SOURCE_COMMIT` first if you want it to match; runtime code is unchanged since `26f4e85`) | TK-BE-002, 008, 014 |
| 2 | Release config preflight | `npm run check:release` (on the runtime env) | no missing variable | TK-BE-013 |
| 3 | Read-only database audit | `DATABASE_URL=<SELECT-only role> npm run audit:sessions && npm run audit:phones && npm run audit:cutover` then `psql "$DATABASE_URL" -X -f docs/READONLY-DB-AUDIT.sql` | JSON/counts | TK-BE-004, 022, 024 |
| 4 | Archive preflight | `npm run check:archive -- <users.ndjson> <sessions.ndjson>` | issue categories, `nigerianRuleSimulation` counts | TK-BE-007 |
| 5 | SMTP handshake | `node scripts/smtp-check.js` (sends nothing) | PASS | TK-BE-008 |
| 6 | One real SMTP delivery | `SMTP_TEST_TO=<test mailbox> SMTP_CONFIRM_SEND=yes node scripts/smtp-check.js --send-test` | PASS + mail received (the only step that sends) | TK-BE-008 / E |
| 7 | Live refresh/logout | `BASE_URL=https://backend.takatak.ca LIVE_TEST_EMAIL=<controlled account> node scripts/live-auth-check.js` (type the mailed code) | PASS/FAIL list | TK-BE-001, 016 |
| 8 | Apply TK-BE-007 | per `docs/DECISIONS.md` (2026-12-11) after steps 3-4 numbers | counts reconcile | TK-BE-007 |
| 9 | Upmind no-stored-password confirmation | confirm Upmind accepts a random initial password + reset | written yes/no | TK-BE-007 B |

Order matters: 3 and 4 before 8; 9 before purging `encryptedPassword`. After 1-7 pass, `docs/PROJECT_STATUS.md` can move from BLOCKED to live-verified with these receipts.
