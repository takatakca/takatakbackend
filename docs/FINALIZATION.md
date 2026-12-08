## 2026-12-08 checkpoint — source and CI current; LIVE proof still incomplete

- Current `main`: `8e3614626d847e720c0c62a0ae9291486c0f844c` (PR #22 merge); Backend CI #354 `47986879495` completed-success.
- PR #12 SMTP OTP is merged. Nodemailer TLS implementation is present; `@sendgrid/mail` removed from dependencies; Compose maps the five SMTP variables and startup test fails closed without `SMTP_HOST`. This is source-level verification, not a real SMTP delivery receipt. Coolify Gmail SMTP configuration is recorded as an operator report only.
- PR #21 live deployment receipt is merged into main: Coolify VPS2, `backend.takatak.ca`, runtime SHA `26f4e8565f3048ad1c74eaa22baca783fe76d5c0`, `/health/live`, `/health/ready`, `/health/version` 200 and `verify-rotation.js` 7/7 per operator. A fresh independent web probe from this session could not access these routes; no Coolify control-plane connector was available. Preserve the distinction.
- PR #22 records JWKS code scan of `takatak`, `takatak-v1`, `TAKATAK-APP`: no backend JWKS consumer found. Auth project, partners and non-code consumers remain owner confirmation.
- Still open: live SMTP send receipt; read-only PostgreSQL audits and backup/archive reconciliation; controlled live customer OTP/dashboard/refresh/logout; complete JWKS consumer list; TK-BE-007 owner decisions; canonical Auth contract. No live DB write/import or outbound message was performed.

— Taktak

---

# Finalisation list — TAKATAK backend

Single list of what remains before the backend can be called finished. Details stay in `docs/TASK_QUEUE.md`; evidence in `WORKLOG.md`. Green CI means the code checks passed, **not** that production is deployed.

_Verified against `main` 9f5db43, 2823ceb and, after PR #10, bc837e2 on 2026-12-06: `npm test` 108/108 (Node 22); `npm run test:postgres` 1/1 on a disposable local PostgreSQL 16; `node scripts/check-tracked-secrets.js` passes._

## A. Done in source and verified

| Item | Evidence |
| --- | --- |
| Refresh token hash: stored SHA-256 = verified SHA-256; legacy bcrypt hashes accepted once then rewritten | `test/session.test.js`, `test/authFixesRegression.test.js`, PostgreSQL integration (rotation, replay, logout) |
| Signing key from `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY`; failure never echoes key material | `test/signingKeys.test.js`, `test/authFixesRegression.test.js` |
| Phones stored as +1 E.164; exact (case-insensitive, brand-scoped) Upmind email match | `test/phoneUtils.test.js`, `test/upmind*.test.js`, archive import normalisation in the PostgreSQL integration |
| Isolated customer-session test on PostgreSQL (TK-BE-009 source scope) | `npm run test:postgres`, run in CI with a `postgres:16` service; 1/1 locally on a disposable PG16 |
| OTP cooldown, duplicate phones, phone audit (TK-BE-020/021/022) | Covered on PostgreSQL: atomic cooldown and `audit:phones` in the integration test; `users.phone` UNIQUE + E.164 CHECK in `db/001-initial.sql` |

## B. Needs the owner (no code can close these)

1. **TK-BE-002 / TK-BE-008** — confirm the Coolify service, URL and branch; record the live SHA. Then capture `/health/live`, `/health/ready`, `/health/version` and a real customer OTP → dashboard → refresh → logout receipt. (The agent session's network cannot reach the host, so nothing is verified live.)
2. **TK-BE-001 / TK-BE-023** — generate a new RSA pair outside Git, set it as `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` with a new `JWT_KEY_ID` on the host, redeploy, tell JWT consumers to re-fetch JWKS (steps in `docs/DEPLOYMENT.md`). Done 2026-12-07: new pair live on Coolify (kid `takatak-2026-12`), `d267e29` deployed at `backend.takatak.ca`, JWKS serves only the new kid; consumer re-fetch verification still open (inventory).
3. **After 2** — done 2026-12-07: PR #20 removes `keys/private.pem` from the tree (CI green, `test` success). The old key stays compromised; never trust it again. Merge waits for a live-session refresh/logout test and the consumer inventory.
4. **TK-BE-003** — activate `TAKATAK_LEGACY_AUTH_RETIRED=true` only after consumers are migrated and the owner approves.
5. **Issue #7** — authorised PostgreSQL backup, original archives, and reconciliation of account/session ownership before routing traffic; then run `audit:cutover`, `audit:sessions`, `audit:phones` read-only on the authorised target.
6. **Providers** — real Upmind tenant (TK-BE-006/017/019), Twilio, SendGrid/SMTP contracts verified with consented test users.

Binding rule (AGENT_HANDOFF 2026-12-05): no purchase, outbound message, provider mutation or live data change without an explicit yes for that item.

## C. Open engineering items (decisions, not code)

| Item | State and recommendation |
| --- | --- |
| TK-BE-007 | **Tool added:** `npm run check:archive -- users.ndjson sessions.ndjson` is a read-only preflight on the local archive files (no database, no network). It reports counts and line numbers only, never emails or phones: 0-prefixed national numbers (e.g. Nigerian `0803…`), invalid phones, duplicate emails, duplicate numbers after +1 normalisation, sessions without an owner, and how many users still hold a reversible password. `import:archive` rolls back the whole archive on the first bad row, so run this first. **Owner decisions:** (1) how to map 0-prefixed numbers (recommended: only to +234 and only after the owner confirms those customers are Nigerian; then a reviewed mapping file, never a guess); (2) reversible password storage: it is cleared once the Upmind client is linked, so recommended path is to keep it only until then and drop the field with the canonical Auth cutover |
| TK-BE-010 | Canonical TAKATAK Auth, entitlements and tenant scoping depend on the Auth project, not on this repository. Nothing codeable here until that contract exists |
| Competitor gaps | Passkeys, adaptive MFA, SAML/OIDC/SCIM, audit logs: `docs/COMPETITIVE-REVIEW.md` |

## Live verification and TK-BE-002 (confirming the Coolify host)

Not possible from the agent session: the proxy returns 403 for the documented host (`takatak.onrender.com`, the old frontend) and the Coolify backend URL is not confirmed. No proxy workaround was attempted. No live SHA or health receipt exists.

What the owner does (about ten minutes, no secret is shown or needed):
1. In Coolify, open the resource whose source is `takatakca/takatakbackend`, branch `main`. Note its service name, public URL, auto-deploy setting and last deployed commit.
2. From any machine: `curl -fsS https://<backend-url>/health/live`, `/health/ready`, `/health/version`. `/health/version` must show the same SHA as `git rev-parse origin/main` (currently bc837e2 plus any later merge).
3. Write the service name, URL, branch and SHA into `docs/DEPLOYMENT.md` (no secrets) and close TK-BE-002.
4. To let the agent session probe it, send the backend URL; its host then has to be allowed in the environment's network settings, which only the owner can approve.

## D. Order of work

1. B1 → B2 → B3 (owner), then re-verify with the receipts in B1.
2. B5 and B6 before any customer traffic.
3. C items by priority after the release gates are green.

## Merge decisions prepared (2026-12-06)

**PR #11 — `check:archive` (TK-BE-007 preflight).** Code is ready (112/112, CI green). It was NOT run on the real archive: this session has no copy of the two NDJSON files (users, sessions), no database access and no mounted owner folder. Access missing: the archive export files, placed in a private location the agent can read (or Matt runs `npm run check:archive -- <users.ndjson> <sessions.ndjson>` himself and shares only the printed counts, which contain no emails or phones). Merging #11 does not depend on that run; the import in TK-BE-007 does (exit code 2 = blocking issues).

**PR #12 — SMTP-only OTP (opened by takatakca). Recommendation: YES, merge.** TLS is enforced (STARTTLS required on 587/2525, implicit TLS on 465, port 25 refused, TLS 1.2+, certificate validation on), there is no HTTP fallback, errors are sanitised, the transport is closed; 110/110 tests and the secret guard pass on c2f0d4e. Conditions before the deploy that follows the merge: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SENDER_EMAIL` on the Coolify resource (without them OTP email fails closed with "not configured"; `SENDGRID_API_KEY` is no longer read). Minor remarks, to be fixed AFTER the merge decision, not before: remove unused `@sendgrid/mail` from package.json/lock; update the `SENDGRID_API_KEY` mentions in test/startup.test.js and test/authFixesRegression.test.js. Live SMTP delivery remains unverified (no provider access).


**TK-BE-007 update (2026-12-07):** `npm run check:archive` now also prints `nigerianRuleSimulation` (counts only): how many 0-prefixed numbers WOULD become a valid +234 number, how many would still be invalid, and how many would collide with another number. It is a simulation; the rule is **not applied** anywhere in the import and stays off until the owner confirms the clients are Nigerian. Run it on the real archive (needs the NDJSON files, which this agent cannot reach) and share only the printed counts.
