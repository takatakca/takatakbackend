# Go-live sequence for main (Coolify, PostgreSQL 16)

Prepared 2026-12-07 from `compose.yaml`, `Dockerfile` and the scripts on main b71e5a0 (CI success). **Nothing here has been run against a live host**: the host/resource (TK-BE-002) and the secrets are owner items. No secret value belongs in Git, chat, logs or PRs; this document lists names only.

## 0. Gates (owner)
1. Confirm the Coolify resource, repository, branch (`main`) and the public HTTPS URL; record the non-sensitive service ID, URL and branch in `docs/DEPLOYMENT.md`.
2. Authorised PostgreSQL backup and the original customer archive (issue #7). Run `npm run check:archive -- <users.ndjson> <sessions.ndjson>` first; exit 2 means blocking data issues.
3. Decide: reversible password storage (TK-BE-007) and the 0→+234 phone rule (only after confirming clients are Nigerian).

## 1. Variables to set in Coolify (names only)
Required by `compose.yaml` (the stack refuses to start without them): `POSTGRES_PASSWORD`, `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, `JWT_KEY_ID`, `ISSUER` (HTTPS), `CORS_ORIGINS` (exact HTTPS origins), `SOURCE_COMMIT` (the deployed Git revision; it feeds `/health/version`).
Optional but needed for features: `SMTP_HOST`, `SMTP_PORT` (465, 587 or 2525), `SMTP_USER`, `SMTP_PASSWORD`, `SENDER_EMAIL` (email OTP; without them it fails closed); `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and the Twilio verify service (SMS); `UPMIND_KEY`, `UPMIND_BRAND_ID`; `PASSWORD_ENCRYPT_SECRET`.

Because `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` are mandatory in the compose file, **deploying this stack and the key rotation (docs/KEY-ROTATION.md steps 1–3, 5) are the same event**: generate the new pair outside Git, store it as secrets, never reuse the legacy `kid`.

## 2. Deploy (owner, or an agent only on an explicit yes)
1. Deploy the exact main SHA that has green CI; set `SOURCE_COMMIT` to it.
2. In the running environment: `NODE_ENV=production npm run check:release` (presence of variables, key-pair match, rejection of the exposed key, HTTPS issuer/CORS).

## 3. Verify (agent, read-only, once the URL is confirmed and reachable from the session)
```bash
BASE_URL=https://<confirmed-host> EXPECTED_SHA=<main sha> EXPECTED_KID=<new kid> node scripts/verify-rotation.js
```
It checks `/health/live`, `/health/ready`, `/health/version` (SHA equals main) and that the JWKS holds one new RS256 key. Then, with controlled test identities only: email OTP sign-in (needs SMTP), refresh with cookies, logout, an old token rejected (401), dashboard scoped to its owner. If the session's proxy still refuses the host, record that and ask the owner to run the command and share the PASS/FAIL lines.

## 4. After a green verification
- Record the evidence (SHA, URL, date, PASS lines) in `docs/DEPLOYMENT.md`, `docs/AGENT_HANDOFF.md` and `WORKLOG.md`.
- Run the read-only audits against PostgreSQL with an authorised account: `npm run audit:sessions`, `npm run audit:phones`, `npm run audit:cutover`.
- Open the PR removing `keys/private.pem` using the change list in `docs/KEY-ROTATION.md` (step 7).

## 5. Rollback
Redeploy the last healthy SHA from the Coolify deployment history (never force-push main). Never restore the compromised legacy signing key or reuse its kid. Roll back only to a compatible revision using the new trusted key pair; if no safe compatible revision exists, stop traffic and coordinate recovery with the owner. Preserve PostgreSQL data and verify backup compatibility before any restore.
