# Go-live sequence for main (Coolify, PostgreSQL 16)

Prepared 2026-12-07 from `compose.yaml`, `Dockerfile` and the scripts on main b71e5a0 (CI success). **Nothing here has been run against a live host**: the host/resource (TK-BE-002) and the secrets are owner items. No secret value belongs in Git, chat, logs or PRs; this document lists names only.

## 0. Gates (owner)
1. Confirm the Coolify resource, repository, branch (`main`) and the public HTTPS URL; record the non-sensitive service ID, URL and branch in `docs/DEPLOYMENT.md`.
2. Authorised PostgreSQL backup and the original customer archive (issue #7). Run `npm run check:archive -- <users.ndjson> <sessions.ndjson>` first; exit 2 means blocking data issues.
3. Decide: reversible password storage (TK-BE-007) and the 0→+234 phone rule (only after confirming clients are Nigerian).

## 1. Variables to set in Coolify (names only)
Required by `compose.yaml` (the stack refuses to start without them): `POSTGRES_PASSWORD`, `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, `JWT_KEY_ID`, `ISSUER` (HTTPS), `CORS_ORIGINS` (exact HTTPS origins), `SOURCE_COMMIT` (the exact 40-character checkout SHA supplied as the Docker build argument).
Optional but needed for features: `SMTP_HOST`, `SMTP_PORT` (465, 587 or 2525), `SMTP_USER`, `SMTP_PASSWORD`, `SENDER_EMAIL` (email OTP; without them it fails closed); `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and the Twilio verify service (SMS); `UPMIND_KEY`, `UPMIND_BRAND_ID`; `PASSWORD_ENCRYPT_SECRET`.

The Docker build writes `.build/release.json` and the OCI `org.opencontainers.image.revision` label from `SOURCE_COMMIT`. Production `GET /health/version` reads the image manifest only. Any runtime `RELEASE_SHA`, `RENDER_GIT_COMMIT` or `GIT_COMMIT_SHA` value, if supplied, must be a valid SHA matching that manifest or the startup preflight fails closed. See `docs/BUILD-PROVENANCE.md` for the exact invariant and receipt.

The RS256 signing-key rotation to kid `takatak-2026-12` is recorded as completed on 2026-12-07. Do not generate or replace the pair again as part of this release without Matt's separate authorization. Verify that the configured private/public pair matches, never reuse the legacy kid, and reconcile all code and non-code JWKS consumers.

## 2. Deploy (owner, or an agent only on an explicit yes)
1. Deploy the exact main SHA that has green CI; set `SOURCE_COMMIT` to it.
2. In the running environment: `NODE_ENV=production npm run check:release` (presence of variables, key-pair match, rejection of the exposed key, and equality of the build manifest and revision environment).

## 3. Verify (agent, read-only, once the URL is confirmed and reachable from the session)
```bash
BASE_URL=https://<confirmed-host> EXPECTED_SHA=<main sha> EXPECTED_KID=<new kid> node scripts/verify-rotation.js
```
It checks `/health/live`, `/health/ready`, `/health/version` (SHA equals the build manifest and main), and that the JWKS holds one new RS256 key. Then, with controlled test identities only: email OTP sign-in (needs SMTP), refresh with cookies, logout, an old token rejected (401), dashboard scoped to its owner. If the session's proxy still refuses the host, record that and ask the owner to run the command and share the PASS/FAIL lines.

## 4. After a green verification
- Record the evidence (SHA, URL, date, PASS lines) in `docs/DEPLOYMENT.md`, `docs/AGENT_HANDOFF.md` and `WORKLOG.md`.
- Run the read-only audits against PostgreSQL with an authorised account: `npm run audit:sessions`, `npm run audit:phones`, `npm run audit:cutover`.
- The legacy private key has already been removed from the current tree and CI rejects its reintroduction. Do not create a duplicate removal change; the old Git-history blob remains compromised. Reconfirm the current LIVE key ID and all code/non-code consumers after authorized access is restored.

## 5. Rollback
Find last known healthy deployed SHA in the provider history and revert/redeploy using the deployment platform's supported safe procedure; do not force-push GitHub main. Never restore the compromised legacy signing key or reuse its kid. Roll back only to a compatible revision using the new trusted key pair; if no safe compatible revision exists, stop traffic and coordinate recovery with the owner. Preserve PostgreSQL data and verify backup compatibility before any restore.
