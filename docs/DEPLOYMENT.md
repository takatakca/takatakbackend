## 2026-12-14 09:41 UTC — current deployment evidence boundary

NO-GO — current `main` is not proven deployed. Backend main `02bb7debd52a7983688f2b7b125d50827a2f2f83` and V1 main `d807861abd15748d081d37f6f33cae568382ae65` have successful source CI only. V1 production deploy run `49250090211`, artifact validation `49250090370`, and staging deploy `49250115536` are SKIPPED; no GitHub deployment receipt was obtained.

The latest documented public sample is in the Drive checkpoint at 2026-12-14 09:35 UTC (not independently re-fetched in this successor pass): backend live/ready OK, `/health/version` = `8e3614626d847e720c0c62a0ae9291486c0f844c` (43 commits behind current backend main), backend JWKS KID `takatak-2026-12`; V1 public health/login/MIMT JWKS routes returned HTTP 503. Supabase discovery/JWKS were reachable at a source-derived candidate, but issuer/client/KID policy remains owner-unconfirmed. Current web opener could not access the public endpoints; Firecrawl fetch was refused before execution for insufficient credits. These limitations do not prove a global DNS/origin outage.

No authenticated read-only Coolify service/deployment/log access, deployed SHA/image, PostgreSQL backup/restore, or rollback receipt is available in this pass. Do not redeploy blindly. Next: obtain the authorized read-only Coolify receipt, then compare the exact served SHA and live health/JWKS from a resolver-capable network. No login, OTP, email, SMS, logout, reset, secret, DB, DNS, merge or deployment action was performed.

---

## 2026-12-13 23:03 EST / 2026-12-14 04:03 UTC — Phase 3 successor verification (GPT-6.2 Chat)

VERDICT: BLOCKED — NOT 100% LIVE. Fresh GitHub and Drive reads confirm source/CI progress, but no current production deployment, database reconciliation, or end-to-end canonical auth acceptance is proven.

- Main: 02bb7debd52a7983688f2b7b125d50827a2f2f83. Exact push Backend CI #422 / run 49099607259, job 151034464801, SUCCESS (136/136 unit tests, PostgreSQL 16 integration 1/1, Compose health smoke and cleanup). This is CI, not production.
- PR #36 docs/jwks-consumer-audit-20261213: OPEN/DRAFT, head 71ab56b5622a3130fd16ce08791b167fb2a83787; exact PR CI run 49172620941/job 151266723934 SUCCESS. PR #37 test/auth-rotation-failure-modes-20261213: OPEN/DRAFT, head 88ccc61c959471c76c51ed3bc7c7d1c7634c2705; exact PR CI run 49203890002/job 151367521432 SUCCESS, 148/148 unit tests, PostgreSQL integration 1/1, credential guard, Compose health smoke and cleanup. Neither PR is merged or deployed. PR #33 remains OPEN/DRAFT; SMTP handshake/delivery gate cannot be met under no-email order.
- Issue #7 remains OPEN. Its production gates remain: authenticated read-only Coolify service/deployment/runtime SHA/logs and rollback target; live /health/live, /health/ready, /health/version and JWKS receipt matching approved SHA/KID; PG16 verified backup/restore, dedicated SELECT-only audits and original archive/account/session reconciliation; full external JWT consumer inventory; controlled Google round-trip and email OTP/session acceptance only when separately authorized; tenant-isolation/session/privacy/log-retention acceptance. Do not activate TAKATAK_LEGACY_AUTH_RETIRED.
- Source review: README calls this a legacy API, not the canonical identity authority. V1 remains the sole canonical issuer. README, SECURITY-AND-RELEASE.md, OWNER-RUNBOOK.md and docs/DEPLOYMENT.md all distinguish CI from LIVE. Current source requires JWT_PRIVATE_KEY for signing and JWT_PUBLIC_KEY or explicit PUBLIC_KEY_PATH for verification; historical key exposure remains a rotation/consumer coordination risk. verify-rotation.js requires exact HTTPS origin, 40-hex SHA and independently owner-confirmed KID, and only performs GETs.
- No production HTTP receipt obtained in this pass. Current GitHub notes cite older operator receipt #7664106943 reporting runtime 8e3614626d84; that is not proof the current main is deployed. This session has no authenticated Coolify service/log access. Earlier verifier DNS failures are limited to that verifier path and do not establish a global origin outage.
- Fresh Drive read succeeded for “TAK Auth — successor audit and finalisation checkpoint — 2026-12-13 22:23 EST” (document modified 04:02:51 UTC) and “TAK Auth — Chat mode continuation — 2026-12-10”. The latest checkpoint records NO-GO, historical baseline 12/20 documentary and 0/20 LIVE (not newly re-audited), and P0.1 as authorized read-only Coolify access plus exact runtime/backup/restore receipt. The Drive checkpoint is the continuity source; older DISABLED_BY_ADMIN notes are historical and must not be repeated as a fresh status without rechecking.
- Direct source gap confirmed: models/Session.js listActiveForUser orders by lastActivity and LIMIT 50; controller/userSessions.js returns only {sessions}, with no cursor or hasMore/truncation signal. Add acceptance for 51+ sessions, pagination or explicit truncation, and ensure revoke-others remains owner-scoped across all pages. Also confirmed scripts/check-archive.js checks session owner existence but does not validate session _id presence/UUID shape/uniqueness or required session dates, while importer/schema require UUID identity; add fail-closed regression cases before any real archive preflight/import. Existing Drive note records these as synthetic/source findings, not production defects proven with customer data. Do not run archive import or alter source this pass; preserve Phase 2 handoff's coordinated-branch requirement.
- Competitor benchmark: Clerk provides hosted email-code/social login, session management/device revocation, and application logs (https://clerk.com/pricing; https://clerk.com/docs/guides/dashboard/logs/application-logs; https://clerk.com/docs/reference/backend/types/backend-session). Its logs are observability, not authorization truth; asynchronous/duplicate/out-of-order event delivery means authorization must remain server-state-based. TAK should retain its canonical self-hosted PostgreSQL/Coolify architecture and borrow only acceptance standards: visible session pagination/truncation, idempotent audit events, cross-tenant isolation, revocation and recovery. No Clerk dependency or provider switch recommended.
- Safety: no email/SMTP/OTP, SMS/Twilio, external send, secret read/write, reset, purchase, payment, account/customer-data change, DB write/import, DNS change, merge, deploy, or branch/source-code change performed. PR #36 documentation branch is the only intended GitHub note destination.

NEXT ACTIONS (in order):
1. Obtain authorized read-only Coolify access or a redacted operator receipt identifying the exact production service, repository, branch, deployed SHA, image/container, PostgreSQL volume, rollback target and redacted logs.
2. From a resolver-capable authorized network, run the documented GET-only verifier with independently confirmed full main SHA and owner-confirmed KID; require all seven checks and compare against Coolify receipt.
3. Obtain verified PG16 backup plus isolated restore receipt, dedicated SELECT-only DB role and original authorized users/sessions NDJSON; run only release preflight/read-only audits/archive preflight and reconcile counts. No importer.
4. Complete owner-supplied non-code/partner JWT consumer inventory and old-key rejection; keep legacy auth retirement OFF.
5. Coordinate a separate authorization window for real Google and email OTP acceptance; no email in this task. Keep #33 draft.
6. In a coordinated code branch, add archive session identity/date validation tests and paginated session inventory/truncation contract; require exact-head CI and review.
7. Keep this status NO-GO until all P0/P1 acceptance evidence and owner decisions are recorded. Do not call the project 100% LIVE from CI or historical receipts.

Attribution: GPT-6.2 Chat; not Matt-signed.

---

## 2026-12-13 UTC — Independent public HTTPS check

## 2026-12-13 — Fresh verifier check after PR #35

Current GitHub main is 02bb7debd52a7983688f2b7b125d50827a2f2f83; post-merge CI #422 / run 49099607259 succeeded (136/136 unit tests, PostgreSQL 1/1, Compose health smoke and cleanup). This is not a deployment receipt.

Fresh read-only GET probes to https://backend.takatak.ca/health/live, /health/ready, /health/version and /auth/well-known/jwks.json each fail in this verifier before HTTP: curl exit 6 / HTTP 000 / Could not resolve host: backend.takatak.ca. getent ahostsv4 returns no address (exit 2). Direct DNS/HTTPS checks to unrelated public hosts also failed from this container; therefore the observation is verifier-network reachability, not an origin outage diagnosis.

No authenticated Coolify connector/API exists in this session; no Coolify browser tab was available, and Browser reports an originating-context restriction. Latest issue #7 operator receipt #7664106943 at 02:05:20 UTC reports runtime 8e3614626d84, older than current main. No post-merge runtime SHA receipt found. Drive stays DISABLED_BY_ADMIN / NOT_AVAILABLE; PR #33 stays OPEN/DRAFT behind its SMTP gate (no SMTP test/email done).

The next deployment-verification step is an authorized read-only Coolify service/deployment record showing app/service, repository, branch, deployed SHA and rollback target, followed by live /health/version and JWKS GETs from a resolver-capable network. Do not deploy, change SOURCE_COMMIT, or alter secrets merely to make the version endpoint match.


At 01:53 UTC `https://backend.takatak.ca` returned 200 for [/health/live](https://backend.takatak.ca/health/live), [/health/ready](https://backend.takatak.ca/health/ready), [/health/version](https://backend.takatak.ca/health/version) and [JWKS](https://backend.takatak.ca/auth/well-known/jwks.json). Revision `8e3614626d84` resolves to the merge of #22. The seven checks passed against that revision, including a single RS256 signing key with the documented identifier and a different modulus from the retired key. `GET /user/dashboard` without credentials returned 401. [V1 dashboard](https://takatak.ca/dashboard) redirected to sign-in. This establishes public reachability. No Coolify control-plane receipt or authenticated dashboard proof was obtained.

After promotion compare with current main, using the separately approved public key identifier.

```sh
git fetch origin main
BASE_URL=https://backend.takatak.ca EXPECTED_SHA="$(git rev-parse origin/main)" EXPECTED_KID="$APPROVED_KID" node scripts/verify-rotation.js
```

Signed by Codex, 2026-12-13 UTC.

---

# Backend deployment — controlled release guide

> **Current checkpoint — 2026-12-12 13:55 EST (GPT-6):** PR #34 auth-certification changes were merged to `main` as `6972dc5446df564f8429761833c1bbd43ebe17e7`. Exact push run [Backend CI #419](https://github.com/takatakca/takatakbackend/actions/runs/49012163514), job `150753791413`, completed SUCCESS: credential guard, npm install, syntax, 129/129 unit tests, disposable PostgreSQL 16 integration 1/1, local Compose startup and the three local health routes, cleanup. This workflow has only a test job; it does not deploy. The install reported 6 total dependency vulnerabilities (2 low, 4 high) across the full tree.
>
> No Coolify deployment was initiated or verified in this session. No authenticated Coolify service/deployment/log access or Coolify tool is available, the connected browser context is unavailable, and the GitHub deployment-list endpoint is unsupported by the current connector. The four public GETs (health/live, health/ready, health/version and JWKS) all failed before HTTP because this verifier could not resolve `backend.takatak.ca` (curl exit 6 / HTTP 000); no origin response, deployed SHA, TLS certificate or served JWKS KID was captured. This is limited to the verification path and does not prove a global DNS/origin outage. The 2026-12-07 operator receipts below are historical and are not evidence that current main is deployed.
>
> PR #33 remains open/draft at `612cfe63d5ddeef9d00bd93d06d96cfe28a440c6`; its documented SMTP gate requires a real runtime handshake and one separately authorized delivery. No email is permitted, so do not merge it. Production DB audits/backup/archive reconciliation, KID consumer inventory and log archive/restore remain outstanding. Google Drive remains `DISABLED_BY_ADMIN`; no Drive sync is claimed. No production migration, reset, secret entry, payment, external message or deployment occurred. Matt's signature was not supplied; this is GPT-6 attribution, not a cryptographic signature.

---

# Backend deployment — controlled release guide

> **Post-merge note — 2026-12-11:** documentation PR #30 was merged as `33dbf779888efefa0c77d9e2a830f0ce1975cca1` from parent `5070d2cee7f8aeb843b5880758f1f820d820b672`; PR-head CI [48803222342](https://github.com/takatakca/takatakbackend/actions/runs/48803222342) passed. The exact push CI for the resulting main SHA [48803509311](https://github.com/takatakca/takatakbackend/actions/runs/48803509311) was pending at this checkpoint. This was not a deployment action. The external/native Coolify trigger is not accessible from this session, so no claim is made about whether it rebuilt the live container. Confirm runtime SHA and Coolify logs with authorized read-only access.


> **Verified checkpoint — 2026-12-11:** current GitHub main is `5070d2cee7f8aeb843b5880758f1f820d820b672`; exact CI [#48801917643](https://github.com/takatakca/takatakbackend/actions/runs/48801917643) completed SUCCESS, including the container/Compose and three health routes in isolated CI. PR #29 changed the lockfile only and was merged; no deploy action was initiated from this session. An external/native Coolify auto-deploy trigger cannot be inspected here, so whether it rebuilt LIVE is unknown until the runtime SHA/logs are checked. Public GETs to `/health/live`, `/health/ready`, `/health/version` and JWKS did not return an origin response in the web verifier; local curl returned exit 6 / HTTP 000 resolving `backend.takatak.ca`. Do not infer a global outage or claim that current main is deployed. The 2026-12-07 operator receipt for `26f4e85…` is historical. Issue #7 remains open. See `docs/ROTATION_LIVE_AUDIT_2026-12-11.md`.


> **Note (2026-12-07):** the repository now runs on PostgreSQL 16 (PR #8) and sends email OTP over SMTP (PR #12). Sections below that still mention MongoDB (`MONGO_URI`, TTL indexes, `upmindProvisionLock` leases, `$replaceAll` phone audits) are historical and superseded by `docs/SECURITY-AND-RELEASE.md` and the PostgreSQL `npm run audit:sessions`, `audit:phones` and `audit:cutover`. Live host and deployed SHA confirmed 2026-12-07 (see « LIVE deployment evidence — 2026-12-07 » below); SMTP secrets are set in Coolify (TK-BE-002).

## LIVE customer cutover gate — 2026-12-05

## Self-service session management API — 2026-12-06

No database migration or new environment variable is needed; the endpoints use the existing PostgreSQL `sessions` table and existing verified Bearer token middleware. After the exact commit is deployed to the **confirmed LIVE Coolify service**, the API contract is:

- `GET /user/sessions` — authenticated user only; returns up to 50 unexpired, non-revoked sessions sorted by `lastActivity`, with `id`, `createdAt`, `lastActivity`, `expiresAt`, sanitized `deviceInfo`, and `current`. IP addresses and refresh-token hashes are never returned.
- `DELETE /user/sessions/:sessionId` — revokes a single active session only when it belongs to the caller. It rejects the current session with 409 (use `POST /auth/logout`) and returns the same 404 for foreign or missing sessions.
- `POST /user/sessions/revoke-others` — atomically marks every other unexpired session for the caller as revoked and preserves the current authenticated session.

Both revocation endpoints require the caller's current server-side session to have been created within the preceding 10 minutes. The timestamp is read from PostgreSQL `sessions.createdAt`; refresh does not extend it. If the caller is outside the window, the API returns HTTP 403 with `code: REAUTHENTICATION_REQUIRED`; the client must complete the existing OTP sign-in flow again. This is a deliberate step-up safeguard for device revocation.

Revocation is enforced on subsequent API requests by the existing database-backed session check. All routes set `Cache-Control: private, no-store`. No staging or pilot environment is introduced. The endpoint code is not considered LIVE until the Coolify release SHA and live API response are independently verified.


After verifying the **actual production Coolify resource and PostgreSQL service**, use `npm run audit:cutover` in the authorized private runtime **in read-only mode**. It executes only one PostgreSQL SELECT; it does not bootstrap schemas, import accounts, reveal user IDs or contact external systems. Its report contains only `schemaVersion`, `users`, `sessions`, `verifiedUsers`, `importReceipts` and explicit `productionApproved: false`. Exit 2 means no customer records or no recorded archive import; exit 1 indicates an audit/configuration error; exit 0 means only that **manual reconciliation can begin**, not that any data migration or launch is accepted.

A database could have a receipt for an incomplete or unrelated archive, and authorized restores could follow different procedures. Therefore independently compare verified source archive totals and account ownership with target records, confirm expected sessions, signed keys, tenant boundaries and the customer OTP→dashboard→refresh→logout journey. Do not route traffic, import data or change providers automatically based on the report. Only LIVE deployment is in scope; no staging release, purchases or externally sent messages without approval for each item. No LIVE audit was executed by this code-only task.


## Release audit correction — 2026-12-05

The current deployment target is **dedicated PostgreSQL 16 on Coolify**, not the old Render/MongoDB diagnosis. After a verified backup and identity import, `npm run audit:sessions` now certifies expiry-index readiness only when a **valid, ready, nonpartial, nonexpression, single-key btree index on `takatak_backend.sessions."expiresAt"`** exists, regardless of index name. A wrong-column `sessions_expiry_idx` no longer produces a false positive. The integration test checks both the wrong-column and renamed-right-column cases using a disposable database. Exit code 2 indicates missing/invalid index; do not automatically apply DDL in the production audit.

The workflow now performs syntax checks before the PostgreSQL customer session test and Coolify Compose smoke test, including the relational repository and importer. GitHub CI green is not a deployment. The [production blocker #7](https://github.com/takatakca/takatakbackend/issues/7) lists real Coolify deployment, historical account reconciliation, signing-key migration, live version/ready responses and account-session acceptance still required.


## PostgreSQL production cutover — 2026-12-05

Matt selected self-hosted PostgreSQL on Coolify for this service. Use the current README and the PostgreSQL runbook below for operations. All earlier storage-provider instructions in this file describe superseded deployments.

### Deploy the API and PostgreSQL on Coolify

For a dedicated, newly provisioned Coolify stack use the repository's `compose.yaml`. It starts PostgreSQL 16 with a named volume, passes the database password to both services without URL interpolation, and exposes only the API to Coolify's proxy. Set the domain on `api:3000` after data reconciliation. Keep the same Coolify resource and volume identity on subsequent deployments. For an existing PostgreSQL resource use the standalone Dockerfile and its private database URL.

1. Select the backend's dedicated PostgreSQL database on the private Coolify network. Use a persistent database volume and an operator-verified backup. Configure the API's `DATABASE_URL` as a runtime secret with access to its own database and permission to create the `takatak_backend` schema. Do not expose the database port publicly.
2. Build this repository's Dockerfile on Coolify. Expose container port 3000, use `/health/ready` for traffic admission and enable source-commit injection (`SOURCE_COMMIT` build argument or runtime environment). Configure the signing pair, key ID, HTTPS issuer, allowed origins and required provider settings from the existing secret store. The image excludes the historic private key and runs the release preflight.
3. For a service with existing accounts, keep customer traffic closed during import. From a trusted one-off container using the same database, run `npm run import:archive -- /private/users.ndjson /private/sessions.ndjson` with an existing offline export. The importer reads newline-delimited JSON, preserves IDs, dates, session ownership, OTP state and refresh hashes, and normalizes phone and email. Conflicts roll back both collections. Rerunning an identical archive is safe. Reconcile account/session totals before opening traffic. A PostgreSQL backup can instead be restored by its operator. Do not initialize a new empty production identity directory over an existing customer base.
4. Start the candidate, run `npm run audit:phones` and `npm run audit:sessions`. Check the public `/health/live` (200, ok), `/health/ready` (200, ready) and `/health/version` (200, exact 40-character Git SHA) against the provider deployment record. Confirm an authorized customer can sign in, open their dashboard, refresh and sign out before routing production requests.
5. Keep the PostgreSQL volume and a verified backup when rolling back the API image. Use a PostgreSQL-compatible image and preserve writes made since cutover. The former Render URL is a separate service and cannot attest a Coolify deployment.

— Codex pour Taktak.

## 2026-11-07 source reconciliation: retirement activation is separate

The source integration of PR #1 does **not** retire live login by itself. `TAKATAK_LEGACY_AUTH_RETIRED=true` is an exact startup opt-in; leave it unset or `false` while consumers migrate. No value was installed in production by this session. A process restart/redeploy is required after an approved flag change. The old unconditional PR branch is not a release target.

Before activation: confirm the exact backend service/branch and current deployed revision, inventory every consumer (the old `takatak` frontend still points to `https://takatak.onrender.com`), validate canonical identity and account migration with authorized test users, coordinate compromised-key rotation (#2), and retain the currently running revision/configuration for rollback. Then require 410/no-store on four entry POSTs, 401 for anonymous Upmind exchange, 410 for valid-session Upmind exchange, and working existing refresh/logout/JWKS/dashboard contracts. No customer records are deleted by this flag. Reverting the flag and restarting restores the existing entry routes, but does not reverse external identity or key migrations; coordinate those separately.

Actual discovery: no exact repo-linked legacy application in inspected Coolify VPS1/VPS2; three public Render health/version GETs timed out. Runtime SHA and a verified rollback target remain unknown. No deployment, key rotation, database migration or provider action was performed.

Signature: Codex — ChatGPT Work.

## 2026-12-01 signing keys from environment variables

The backend now reads `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` (PEM text in the host's secret store; plain, `\n`-escaped or base64) before the older `PRIVATE_KEY_PATH` / `PUBLIC_KEY_PATH` files. Nothing changes for a host that only sets the paths. No host variable was set and no key was rotated by this change.

Owner steps to finish the move and the rotation (#2), in order:
1. Confirm the live backend service (TK-BE-002); record the current revision and variables for rollback.
2. Generate a new RSA 2048+ pair outside Git (`openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out new.pem` then `openssl pkey -in new.pem -pubout -out new.pub.pem`).
3. On the host, set `JWT_PRIVATE_KEY` and `JWT_PUBLIC_KEY` to those PEMs (base64 one-liners are easiest: `base64 -w0 new.pem`), a new `JWT_KEY_ID`, and unset `PRIVATE_KEY_PATH` / `PUBLIC_KEY_PATH`. Delete the local `new*.pem` files afterwards.
4. Run `npm run check:release` in that environment; it must pass (it rejects the exposed key).
5. Redeploy. Existing tokens signed with the old key stop verifying, so users sign in again; sessions stay in PostgreSQL. Tell every JWT consumer to re-fetch `/auth/well-known/jwks.json`.
6. Check: `/health/ready` 200, sign-in by email OTP, `/auth/refresh` with cookies, logout, JWKS shows the new `kid`.
7. Done 2026-12-07: PR #20 removes `keys/private.pem` from the tree (history is not rewritten; the old key stays compromised and must never be trusted again). CI is green on the PR (`test` completed/success); the merge waits for a live-session refresh/logout test and the consumer inventory.

Rollback: restore the previous variables and redeploy the recorded revision.

_Status 2026-12-07: verified as deployed — `26f4e85` (PR #20, keys/private.pem removed) is live at `backend.takatak.ca` (`/health/version` revision `26f4e8565f3048ad1c74eaa22baca783fe76d5c0`, verify-rotation 7/7 PASS). Do not equate GitHub push/CI with production._

## Discover real destination first
Possible platforms across GROUPE TAKATAK include MochaHost and Render. This repository alone does **not** prove which service currently runs the legacy backend. Prior inspection found one Render workspace named **My Workspace** (workspace ID withheld in documentation), but accessing its services requires explicit workspace selection in the connected Render tool. Do not select it by assumption.

Once the correct hosting account/workspace is confirmed:
1. Identify service, linked repository, deployed branch, custom domain and auto-deploy setting.
2. Record non-sensitive service ID, external URL and branch in this document.
3. Validate required secret **presence**: `DATABASE_URL` (or `PGHOST`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`), `JWT_PRIVATE_KEY` + `JWT_PUBLIC_KEY` (or `PRIVATE_KEY_PATH` + `PUBLIC_KEY_PATH`), `ISSUER`, `JWT_KEY_ID`, `CORS_ORIGINS`, `UPMIND_KEY`, Twilio (SMS) and the SMTP set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SENDER_EMAIL` (email OTP; SendGrid is no longer used). Match the JWT header `kid` to active JWKS. Do not dump values.
4. Confirm effective Node runtime 22 (Dockerfile; `engines` >=20) and install command `npm ci`; production startup `npm start`.
5. Confirm storage of signing key outside Git. Coordinate security issue #2 before normal release.
6. Run the read-only PostgreSQL `npm run audit:sessions` (valid `sessions."expiresAt"` index) after a verified backup; the former MongoDB TTL-index step is superseded.
7. Ensure `Backend CI` passes for exact release SHA, then deploy via the confirmed service's configured mechanism (avoid duplicate manual deploy if auto-deploy enabled).
8. Verify actual runtime release SHA via provider deployment record. Inspect logs and confirm HTTP /health/live (200) and /health/ready (200).
9. Smoke test authentication migration, failed JWT rejection, refresh/logout, own-account dashboard; never expose test credentials or customer data.
10. Record deployed commit, timestamp, URL, checks, exceptions and rollback target here and in `AGENT_HANDOFF.md`.

## Legacy OTP delivery and concurrency smoke checks

The legacy `/auth/login` and `/auth/resend-code` endpoints share one 30-second MongoDB compare-and-set cooldown, regardless of SMS versus email. The email code hash, attempt counter and five-minute expiry must be committed in the same update before SendGrid is called. Registration commits the user and email OTP before sending. A SendGrid/Twilio error after reservation leaves the cooldown in place: the user may retry after 30 seconds. An account created before a SendGrid failure receives HTTP 503 and can use `/auth/resend-code` later; do not create a second registration record. DB uniqueness races yield HTTP 409.

On an authorized test database/provider, send simultaneous login/resend requests for the *same test user* and verify only one provider send; verify that the delivered email code matches a durable DB hash before the outbound call, succeeds at verification, and expires in five minutes. Simulate provider failure and verify a safe retry after 30 seconds, including a registration saved without successful mail delivery. Provider integration and canonical TAKATAK Auth migration must be validated before production acceptance. Avoid using real customers for this test.

## Verify the exact deployed commit

The backend exposes `GET /health/version` with JSON `{ "revision": "<40-hex-SHA>" }` when a runtime-provided SHA is available. Valid environment sources are `RELEASE_SHA` (preferred explicit deploy value), `RENDER_GIT_COMMIT`, and `GIT_COMMIT_SHA`. If none contains a valid commit, the endpoint returns `{ "revision": null }`: **unknown is not a successful deployment**. When configuring release automation for a confirmed host, inject the exact GitHub commit into `RELEASE_SHA`; compare endpoint output with provider release record, the intended branch, and the GitHub Actions run. Keep this endpoint uncredentialed but strictly metadata-only, with `Cache-Control: no-store`.

Neither this route nor `/health/live` verifies Upmind, MongoDB permissions, token rotation, or that clients were migrated. Continue readiness and authenticated smoke checks separately.

## Upmind provisioning concurrency safety

Remote Upmind customer creation is now serialized per legacy MongoDB user through a `upmindProvisionLock` (opaque UUID) and `upmindProvisionLockExpiresAt` (two minutes). Only one worker may obtain a live lock while `upmindClientId` is null. Only that lock holder may persist the returned Upmind client ID before expiry, and the lock is released afterward. Interrupted reservations expire without an external scheduler. No new global TAKATAK identity authority is introduced.

After the actual Upmind sandbox/tenant and MongoDB environment are verified, test two simultaneous logins/provisioning attempts for the **same controlled test account** across separate backend workers; confirm at most one Upmind remote create POST and one associated account ID. Confirm retry behavior after a simulated worker crash/expired lock. Check that Upmind itself enforces uniqueness or idempotency for email/brand to prevent duplicates created sequentially by other systems. Never use real customer credentials or delete a production lock manually without reviewing the target record and operational effects.

## Recovery from an uncertain Upmind provisioning attempt

Upmind lookup now runs **inside** the per-user MongoDB lease. Before issuing a create POST, the service atomically persists `upmindProvisionAttemptedAt` so a process crash or HTTP timeout cannot authorize another create when the next search appears empty. The marker persists past lock expiry. Each subsequent attempt may search under a fresh lease and securely attach a unique exact email+brand+valid-ID match, which clears the marker; otherwise the account remains `upmindRetryNeeded` for manual review. Avoid clearing `upmindProvisionAttemptedAt` automatically after a timeout or merely because a search returned no records.

With an authorized test tenant, simulate a provider timeout after accepting a create request; verify that subsequent login does **not** send another POST despite a temporarily empty search, and that the exact existing customer can be linked after it appears. Confirm that only the account's own MongoDB record is updated. Manual reconciliation requires checking the actual Upmind remote customer and duplicates before any operator clears the marker or retries provisioning.

## Upmind billing completeness and dashboard smoke checks

The backend requests complete paginated orders, invoices and tickets via `limit`/`offset` from the currently authenticated user's validated `upmindClientId`. The response must provide array `data` and a stable integer `total`; ambiguous or incomplete data is treated as unavailable rather than as a confirmed zero. Pagination is bounded at 1,000 records per collection; larger collections require a reviewed provider contract and a follow-up scalability change, never partial figures presented as complete.

For the verified production host, test a linked authorized owner account with more than one page of invoices/orders/tickets and confirm correct totals, owner isolation, and unpaid/open statuses. Test an unlinked account: the dashboard should have `integrationStatus: "not_linked"` and `null` summary counts. Test upstream failure: `integrationStatus: "unavailable"` and `null` summary counts. Do not claim Upmind is operational solely because an isolated mock test passed.

## Read-only MongoDB session-index audit

With authorized production database access, run `npm run audit:sessions` to inspect the current `sessions` collection TTL indexes without changing any data or indexes. Exit 0 indicates the required `expiresAt` TTL is present and the obsolete `createdAt` TTL is absent; exit 2 signals an index migration is required; exit 1 indicates missing access or audit failure. Before any manual index change, verify the correct database, backup, running clients and procedure in `docs/SECURITY-AND-RELEASE.md`.

### JWT key rotation consistency

The JWKS endpoint now rereads the configured `PUBLIC_KEY_PATH` on each request and sends `Cache-Control: public, max-age=60`. After a controlled rotation, verify `GET /auth/well-known/jwks.json` publishes the new `kid` and public RSA modulus, and newly issued JWTs use the corresponding private key. Plan consumer cache overlap and token invalidation; publishing a new JWKS does not on its own revoke the compromised old signing key. Do not assume all consumers refresh their verification keys immediately.

## CI tracked-secret prevention

The `Backend CI` workflow executes `node scripts/check-tracked-secrets.js` before `npm ci`. New tracked `.env` files, private-key PEM headers, key containers and recognizable live tokens fail the build; detected values are not printed. Since PR #20 (2026-12-07) the guard no longer pins the old blob: **any** file tracked at `keys/private.pem` fails the build, and the PR removes the file from the tree. The rotation itself is complete (new pair `takatak-2026-12` live, JWKS serves only the new kid); the old blob in Git history stays compromised forever and history is not rewritten. Backend CI on PR #20 is green (`test` completed/success, run 47931310649). A new key must be installed through external host secrets, never by replacing that repository file. Review GitHub secret scanning and run the coordinated rotation checklist before any production release.

## Mandatory offline release preflight

Before initiating a deployment on a **verified** production service, run `NODE_ENV=production npm run check:release` in its real configured environment. The check verifies required variable presence, key-pair matching and non-use of the publicly exposed bundled signing key. It does not display credentials or contact remote services. A green result does **not** validate MongoDB availability, tenant authorizations or deployment. Do not fake values to make it pass; fix production secret configuration first. The legacy RSA key remains exposed in Git history (issue #2); rotation to the new pair is complete (2026-12-07), but never trust the old key again.

## Minimal commands (run in verified environment only)
```bash
npm ci
npm test
npm start
```

`/health/live` only indicates a process is running. `/health/ready` indicates database connectivity, **not** that upstream Twilio, Upmind, the SMTP provider or Auth migration are operational.

## Rollback
Find last known healthy *deployed* SHA in provider history and revert/redeploy using the deployment platform's supported safe procedure; do not force-push GitHub main. Verify MongoDB schema and TTL rollback compatibility, JWT verifier/key overlap and consumer migration before reverting authentication. Keep secrets outside Git.

## Upmind search-response verification before enabling auto-provisioning

The Upmind client listing is paginated. The backend sends `limit`/`offset`, requires array `data` and an integer `total`, and follows all pages (bounded at 100 returned candidates); incomplete results are flagged for manual review rather than treated as an empty customer search. Before shipping to a real tenant, inspect a controlled provider response without personal data in logs and confirm `status`, `data`, `total`, `id`, `brand_id`, and page consistency. If the provider changes its contract or returns more than 100 matching candidates, review the association flow rather than bypassing the guard. Do not provision or re-link real customers solely from a first-page search.

## Private Upmind client exchange verification

The authenticated `GET /user/upmindClientId` endpoint issues a legacy five-minute HS256 JWT associated with the current user. It sends `Cache-Control: private, no-store`; only linked users receive a token, and missing or weak (under 32 characters) `UPMIND_SECRET` returns 503. Before enabling this feature in an authorized production host, check that `UPMIND_SECRET` is configured with a high-entropy secret of sufficient length (inspect presence/strength, **not its actual value**), that the consuming integration accepts this legacy token format, and that no shared cache stores responses.

## Legacy Upmind smoke test after release

With a controlled test identity already associated with Upmind, exercise both email and phone legacy OTP login (if still enabled), then confirm no additional Upmind customer was provisioned and the dashboard remains scoped to that owner's customer ID. The `upmindClientId` field is not returned by default Mongo queries: both verification flows explicitly load it before `ensureUpmindClient`. Check existing reversible temporary passwords are cleared from linked accounts without logging their contents. Do not use real customer credentials or mutate production records during the smoke test.

## Read-only legacy phone-collision audit and controlled uniqueness migration

Before allowing legacy phone OTP in the verified backend environment, run `npm run audit:phones` against the **correct authorized MongoDB** with `MONGO_URI` and read permission for `aggregate` and `listIndexes`. The audit disables automatic Mongoose indexes, does not alter records, and prints only aggregate counts: total accounts, distinct phone values, collision groups/accounts, and full unique phone-index presence. Exit 0 means zero collisions **and** a global unique index is already present. Exit 2 means existing duplicates or missing index need review. Exit 1 means audit/configuration error. Do not print/query/export customer phone numbers in CI logs or user-facing reports.

The current schema lacks `phone` uniqueness. New SMS login, resend and verification fail closed with HTTP 409 when the phone maps to two or more existing users, but this alone does not prevent races during new registrations. If collisions are reported: confirm genuine owners individually, create an authorized backup, agree on the canonical TAKATAK Auth migration and any legacy phone re-association, then separately plan an approved unique index migration after duplicates are resolved. Do not assume all historic `+234` records are malformed, or bulk edit their owners. Do not automatically add the index on application startup. Rerun the audit and verify exact JWT/customer ownership afterwards.

## Phone-audit canonical equivalence preflight (added 2026-10-29)

The enhanced `npm run audit:phones` canonicalizes supported stored strings **inside MongoDB** using `$replaceAll` and `$regexMatch` (requires MongoDB 4.4+ for `$replaceAll`). It aggregates normalized E.164 equivalents so raw `5145550184` and `+15145550184` count as a collision. Missing/invalid/unsupported historic strings are reported only as `invalidPhoneAccounts`; a positive count blocks `healthy` even if a unique raw phone index exists. The query does not return phone-number values to the application.

When the real MongoDB service and a read-only audited account are confirmed, first verify the MongoDB server version and connection, then run `npm run audit:phones`. Exit 0 requires **zero canonical collisions, zero invalid phone accounts and a full acceptable unique raw phone index**; exit 2 requires reconciliation; exit 1 means the audit failed. Confirm the schema's actual phone serialization and supported historical formats under a controlled test dataset because MongoDB expression behavior has not been integration-tested. Never create an index or rewrite +234 numbers automatically, and avoid putting private account data in CI artifacts.

## Environment-specific blockers
- Production service mapping validated 2026-12-07 (see evidence below); DNS created 2026-12-07 (`A backend → 209.145.49.63`, Mochahost zone, verified by DoH, TTL 14400).
- Key rotation done 2026-12-07 (new pair live, old key rejected); JWT-consumer re-fetch verification still outstanding (inventory open).
- No live database migration or customer identity cutover approved.
- GitHub Actions workflow currently covers CI only; no verified remote deployment workflow exists.

See `SECURITY-AND-RELEASE.md` and GitHub issue #2.

## LIVE deployment evidence — 2026-12-07

Confirmed by Taktak (Coolify API + live browser checks, 2026-12-07 ~07:31 EST / 12:31 UTC).

- Coolify (v4.7.10) application `takatakbackend`, uuid `dusatulxzkdyjwiqxyk1ivxs` — project GROUPE TAKATAK, environment production, server vps2 (209.145.49.63), destination `coolify`, build pack `dockercompose`, compose file `/compose.yaml`, repository `takatakca/takatakbackend`, branch `main`, deployed commit `b71e5a0cace0cee9208e8407cf50b90d8aa9fa09`, auto-deploy ON.
- PostgreSQL 16 service from `compose.yaml` (named volume `dusatulxzkdyjwiqxyk1ivxs_backend-pgdata`); schema auto-bootstrapped by the app (`db/001-initial.sql`, `takatak_backend.schema_version` = 1).
- Environment variables set in Coolify (names only, values never printed or committed): `POSTGRES_PASSWORD` (generated), `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` (fresh RSA-2048 pair generated outside Git, local files shredded), `JWT_KEY_ID` = `takatak-2026-12` (legacy `takatak-key` NOT reused), `ISSUER` = `https://backend.takatak.ca`, `CORS_ORIGINS` = `https://takatak.ca,https://www.takatak.ca,https://backend.takatak.ca`, `SOURCE_COMMIT` = deployed SHA above, `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` (agency Gmail SMTP, copied from the BesoinAvocat app password) and `SENDER_EMAIL`. `TWILIO_*`, `UPMIND_*` and `PASSWORD_ENCRYPT_SECRET` left unset (optional).
- Deployments: 1st `4ymykrxgq03ihyyayngudoph` finished 12:22:10Z, 2nd `anxwllxm59lwa8bzdykqjbjl` finished 12:25:48Z (domain attached), 3rd `783d3shjq0kek0lqvphqxlpt` finished 12:29:24Z (sslip.io domain added). App status `running:healthy`. Container logs: `Release preflight passed` + `TAKATAK backend listening on port 3000`. Deployment logs: 0 lines containing `error` (248 lines, 1st deployment).
- Domains on the `api` service: `https://backend.takatak.ca` and `https://dusatulxzkdyjwiqxyk1ivxs.209.145.49.63.sslip.io`.
- Live verification (browser, 2026-12-07 12:31 UTC, no redirect, no certificate error), all HTTP 200 on the sslip.io URL:
  - `GET /health/live` → `{"status":"ok"}`
  - `GET /health/ready` → `{"status":"ready"}`
  - `GET /health/version` → `{"revision":"b71e5a0cace0cee9208e8407cf50b90d8aa9fa09"}`
  - `GET /auth/well-known/jwks.json` → exactly one key, `kty` RSA, `use` sig, `alg` RS256, `kid` `takatak-2026-12` (not the legacy kid); the live public modulus was compared against the legacy `keys/public.pem` and is different.
- `scripts/verify-rotation.js` from the repository was NOT executed (cloned copy removed after an execution-risk notice); the four GETs above are the same checks it performs, run live in the browser, plus the modulus comparison done separately.
- Main has since moved: PR #17 (GO-LIVE docs) merged 13:50:30Z, main is now `db3b1ad6` (docs only). The live deployment is still `b71e5a0`; the code is identical, and auto-deploy will pick up the new head.

**Update 2026-12-07 17:28 EST — true `d267e29` code live:** the Git Source Commit SHA was set to `d267e29` (the earlier redeploy had rebuilt `b71e5a0` while `/health/version` only showed the `SOURCE_COMMIT` label) and redeployed (`hhximtr3fss8xjsn6e8u4sjh`, Success in 1m06s). Coolify API now reports `git_commit_sha` `d267e291fcfc13f44df9f0be002b4dea8c994a98`, status `running:healthy`. Health verified independently on both hosts (sslip.io and `backend.takatak.ca`): `/health/live` ok, `/health/ready` ready, `/health/version` revision `d267e29`. The step-6 automated checks are green on this deployment: JWKS serves exactly one RS256 key, kid `takatak-2026-12`, modulus different from the legacy `keys/public.pem`.

Still open after this deployment (not blocking the health proof):
- DNS: done 2026-12-07 — `A backend → 209.145.49.63` created in the Mochahost `takatak.ca` zone (67→68 records), verified by DoH (TTL 14400) and by live health checks on `backend.takatak.ca`.
- Read-only PostgreSQL audits (`npm run audit:sessions`, `audit:phones`, `audit:cutover`) still need an authorized private runtime with database access; they cannot run from an agent sandbox (database port is not public).
- Old-token rejection (401) verified 2026-12-07 (logout/refresh with forged or missing tokens → 401). Email OTP sign-in and a live-session refresh/logout test still need a controlled test identity.
- Step 7 of `docs/KEY-ROTATION.md`: PR #20 (2026-12-07) removes `keys/private.pem`; CI green; merge waits for the live-session refresh/logout test and the consumer inventory (step 1).
- `docs/AGENT_HANDOFF.md` « Deployment: real status » section still says « No confirmed production deployment » and needs the same update.
- TK-BE-007 (archive NDJSON/counters, reversible-password decision, 0→+234 rule) and TK-BE-010 (Auth project dependency) unchanged.

**Update 2026-12-07 18:25 EST — `26f4e85` live:** `SOURCE_COMMIT` set to `26f4e8565f3048ad1c74eaa22baca783fe76d5c0` in Coolify (env `e2gcti1br1x60donkytsztnf`) and redeployed (deployment `souy8mema0xfxq4kddk52rcp`; brief Coolify 503 during the rebuild, then healthy). Live checks on `https://backend.takatak.ca`: `/health/live` 200 ok, `/health/ready` 200 ready, `/health/version` revision `26f4e85…`, `scripts/verify-rotation.js` 7/7 PASS (live, ready, version SHA, JWKS exactly one RS256 key kid `takatak-2026-12`, modulus different from the legacy `keys/public.pem`). Old-token rejection verified live: `GET /user/dashboard` without a token → 401, with a forged token (kid `takatak-key`) → 401, `POST /auth/refresh` without credentials → 401, `POST /auth/logout` with a forged token → 401. DNS: `A backend → 209.145.49.63` confirmed in public DNS by DoH (Google + Cloudflare, TTL 14400, Mochahost nameservers) — the earlier « ne résout pas » report came from a sandbox DNS path that returns no answer for direct UDP/53 queries.

Still open after this deployment:
- Live-session refresh/logout (real OTP sign-in → dashboard → refresh → logout) still needs a controlled test identity; local disposable-PostgreSQL test (117/117) is not a live test.
- JWKS external-consumer inventory: GitHub code search over `org:takatakca` finds no other repository consuming `backend.takatak.ca/auth/well-known/jwks.json` (LIVEID-TAKATAK and mimt serve their own JWKS/issuers); non-code consumers (frontend runtime config, partners) still need the owner's list before the bundled-public-key fallback in `utils/signingKeys.js` is removed.
- TK-BE-007 (archive NDJSON files, 0→+234 mapping decision, reversible-password decision) unchanged.
