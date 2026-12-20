# Owner runbook: everything left to reach "100% verified live"

One page, in order. Every command is read-only or sends nothing unless stated. Nothing here prints a key, token, password, hash, address or phone; never paste secrets into git or chat. No account reset without Matt's explicit yes for that exact account.

| # | Step | Command (run where the variables live) | Evidence to record (status/count only) | Closes |
|---|---|---|---|---|
| 1 | Public health + JWKS (no account) | `BASE_URL=https://backend.takatak.ca EXPECTED_SHA=$(git rev-parse origin/main) EXPECTED_KID="$APPROVED_KID" node scripts/verify-rotation.js` | PASS lines; `/health/version` = main SHA (compare with actual provider deployment receipt; never change SOURCE_COMMIT merely to match) | TK-BE-002, 008, 014 |
| 2 | Release config preflight | `npm run check:release` (on the runtime env) | no missing variable | TK-BE-013 |
| 3 | Read-only database audit | `DATABASE_URL=<SELECT-only role> npm run audit:sessions && npm run audit:phones && npm run audit:cutover` then `psql "$DATABASE_URL" -X -f docs/READONLY-DB-AUDIT.sql` | JSON/counts | TK-BE-004, 022, 024 |
| 4 | Archive preflight | `npm run check:archive -- <users.ndjson> <sessions.ndjson>` | issue categories, `nigerianRuleSimulation` counts | TK-BE-007 |
| 5 | SMTP handshake | `node scripts/smtp-check.js` (sends nothing) | PASS | TK-BE-008 |
| 6 | One real SMTP delivery | `SMTP_TEST_TO=<test mailbox> SMTP_CONFIRM_SEND=yes node scripts/smtp-check.js --send-test` | PASS + mail received (requires explicit Matt approval; step 7 also sends OTP) | TK-BE-008 / E |
| 7 | Live refresh/logout | `BASE_URL=https://backend.takatak.ca LIVE_TEST_EMAIL=<controlled account> LIVE_AUTH_CONFIRM_SEND=yes node scripts/live-auth-check.js --send-otp` (Matt must explicitly approve this specific controlled account; both opt-ins required; interactive TTY, hidden input) | PASS/FAIL list | TK-BE-001, 016 |
| 8 | Apply TK-BE-007 | per `docs/DECISIONS.md` (2026-12-11) after steps 3-4 numbers | counts reconcile | TK-BE-007 |
| 9 | Upmind no-stored-password confirmation | confirm Upmind accepts a random initial password + reset | written yes/no | TK-BE-007 B |

Order matters: 3 and 4 before 8; 9 before purging `encryptedPassword`. Do not mark live-verified until all applicable gates, archive reconciliation, consumer inventory and log restore evidence are complete. No email or production changes under the current no-send order.


**Rotation evidence gate:** Set `APPROVED_KID` to the independently approved current public key identifier before running the command (and `APPROVED_SHA` to the independently approved release revision where used). Both expected SHA and KID are mandatory for a passing receipt; `/health/version` must return HTTP 200. Never alter runtime metadata merely to obtain a match. No OTP, SMTP delivery or production mutation is authorized by this GET-only check.
