## 2026-12-14 09:41 UTC — current source / LIVE status

VERDICT: NO-GO — NOT 100% LIVE VERIFIED. This was a read-only successor recheck; no application/runtime source was changed.

- GitHub main re-read: V1 `d807861abd15748d081d37f6f33cae568382ae65` (main CI `49069017437` SUCCESS); backend `02bb7debd52a7983688f2b7b125d50827a2f2f83` (main CI `49099607259` SUCCESS). CI is source evidence only.
- Backend open draft PRs exact-head CI: #36 `6672436131714e18644056ed4d9ab4d27fceeb40` / run `49255585213` SUCCESS; #37 `9dd0f62cbb62b7dfd1c2d5f975a611cce2576224` / run `49252121255` SUCCESS; #38 `e4039af0afb261cbb9a7991296de60b0da10f97a` / run `49252688096` SUCCESS; #39 `9a9469e550db953a720f17a75198f44b486452df` / run `49246671734` SUCCESS. All remain OPEN/DRAFT/UNMERGED.
- PR #33 remains OPEN/DRAFT at `612cfe63d5ddeef9d00bd93d06d96cfe28a440c6`, 1 commit ahead / 23 behind current backend main; its real SMTP handshake/delivery gate is not satisfied and the current no-email instruction prohibits attempting it. PR #541 in V1 remains OPEN/DRAFT, not mergeable, 17 ahead / 46 behind current V1 main; scope reservation only.
- Latest V1 GitHub Actions deployment-related runs observed: production deploy `49250090211` SKIPPED, production artifact validation `49250090370` SKIPPED, staging deploy `49250115536` SKIPPED. No GitHub deployment receipt for current V1 main.
- Last documented public live sample in the latest Drive checkpoint (14 Dec 09:35 UTC; checkpoint read at 09:36:50 UTC): backend `/health/live` and `/health/ready` returned OK/ready; `/health/version` reported `8e3614626d847e720c0c62a0ae9291486c0f844c`, 43 commits behind backend main; backend JWKS returned RS256 KID `takatak-2026-12`. Supabase discovery/JWKS were reachable at the source-derived candidate, but canonical issuer/key/client contract remains owner-unconfirmed. `takatak.ca` V1 public health/login/MIMT JWKS routes returned HTTP 503. This is the latest documented sample, not a fresh response from this successor pass.
- This pass could not independently refresh public HTTP endpoints: the web opener reported the URLs inaccessible; the optional Firecrawl fetch was refused before execution because the connected account had insufficient credits. No global DNS/origin outage is inferred. No authenticated read-only Coolify service/log access is available.
- Still open: Coolify service/repo/branch/deployed SHA/image/log/rollback receipt; stable V1 runtime; verified PostgreSQL 16 backup/restore and dedicated SELECT-only audit role; read-only cutover/session/phone audits; original archive reconciliation and owner TK-BE-007/Upmind decisions; full code/non-code/partner JWT consumer and issuer/JWKS contract; mandatory nonce and phone-scope decision; controlled Google/email OTP/session acceptance only under separate authorization; SMTP receipt; log retention/backup/restore policy. Keep `TAKATAK_LEGACY_AUTH_RETIRED` disabled.
- Safety: no email, OTP, SMS/Twilio, login, logout, reset, purchase, payment, secret/key read or change, production DB access/write/import, DNS/config change, merge, approval, restart or deployment. No V1 source write. Do not duplicate the existing PR #36/#37/#38/#39 work.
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

## 2026-12-13 UTC — Code compared with production

## 2026-12-13 — Public verification and JWKS inventory continuation

- GitHub main remains 02bb7debd52a7983688f2b7b125d50827a2f2f83. Exact post-merge Backend CI #422 / run 49099607259, job 151034464801, is completed SUCCESS: 136/136 unit tests, PostgreSQL integration 1/1, Compose health smoke and cleanup. This is CI evidence only, not deployment evidence.
- Public GETs to /health/live, /health/ready, /health/version, and /auth/well-known/jwks.json still fail before HTTP from this container: curl exit 6 / HTTP 000 / Could not resolve host: backend.takatak.ca; getent ahostsv4 returns no address (exit 2). Direct checks to unrelated public hosts also failed DNS in this container. Do not infer a global origin or DNS outage.
- No Coolify tool/API was found; plugin discovery for Coolify returned no result. Connected-browser tab listing has no Coolify tab; page access is restricted by browser context/host policy. No authenticated deployment/log receipt was read. Latest operator receipt in issue #7 remains #7664106943 (02:05:20 UTC), reporting older runtime 8e3614626d84.
- PR #33 remains OPEN/DRAFT. Its own SMTP handshake and delivery requirements remain unmet; no SMTP command or email was executed. Google Drive remains DISABLED_BY_ADMIN / NOT_AVAILABLE / installed=false; no Drive access or sync.
- Public source scan of org repositories is now documented in docs/KEY-ROTATION.md. It found configurable OIDC clients in mimt, mimtcaapp and CRYPT4 without a literal backend JWKS URL, while LIVEID uses a separate issuer and KnowledgeAI's public JWKS path is Bluesky-specific. This is not a complete deployed consumer inventory; private environment values, non-code and partner consumers need owner confirmation.
- Source audit correction: keys/private.pem is absent from current main; utils/signingKeys.js requires JWT_PRIVATE_KEY and loads the public verification key only from JWT_PUBLIC_KEY or explicit PUBLIC_KEY_PATH. keys/public.pem remains a retired-key denylist/reference, not a runtime fallback.
- Status: BLOCKED — NOT 100% LIVE VERIFIED. Next exact step: restore authorized read-only Coolify access or provide a redacted deployment receipt naming the current service and deployed SHA, then obtain live GET evidence for version and JWKS from a network that resolves the host. No deployment, DB write, reset, email, payment, secret access or account change was performed.


Refresh preserves current profile claims and rotates the opaque credential once per successful request. Private signing material must be injected through the environment. Ten-digit Canadian and US numbers normalize to +1. Upmind linking requires an exact, unique customer email and brand. Confirmed dashboard sections survive an independent provider failure.

The live backend reported `8e3614626d84` at 01:53 UTC. This predates these changes. The health routes and rotated JWKS passed. Customer authentication, private Upmind data and Coolify configuration remain unverified. V1 owns the interactive dashboard and its separate inventory pilot limit. This API has no global pilot switch. No retirement flag was changed.

Signed by Codex, 2026-12-13 UTC.

---

## 2026-12-12 13:55 EST — current checkpoint (GPT-6)

- GitHub `main` is `6972dc5446df564f8429761833c1bbd43ebe17e7`, merge commit for PR #34 (auth certification guards). PR #34 merged with 11 files changed; it added dual OTP opt-in, exact production-origin restriction, and strict read-only rotation verifier assertions. No real OTP, email, reset, logout, secret access or production mutation was performed.
- Exact post-merge GitHub Actions run [Backend CI #419](https://github.com/takatakca/takatakbackend/actions/runs/49012163514) completed SUCCESS on this SHA; job `test` ID `150753791413`. Credential guard passed (110 files), npm install and syntax passed, unit suite 129/129, disposable PostgreSQL 16 integration 1/1, Compose startup and all three local health routes passed, cleanup passed. This is CI evidence only, not a Coolify deployment receipt.
- `npm ci` reported 6 vulnerabilities in the full dependency tree (2 low, 4 high); this count is not a production-only audit. PR #33 is still open/draft at `612cfe63d5ddeef9d00bd93d06d96cfe28a440c6`; its package-only Nodemailer 10 upgrade remains gated on the real runtime SMTP handshake and one explicitly authorized delivery. The current no-email instruction prohibits completing the delivery gate, so PR #33 remains unmerged.
- Read-only GETs to `/health/live`, `/health/ready`, `/health/version`, and `/auth/well-known/jwks.json` returned curl exit 6 / HTTP 000 because this verifier could not resolve `backend.takatak.ca`. No origin HTTP response, live SHA, TLS result or JWKS kid was obtained. This is evidence about this verifier environment only; do not infer a global DNS or origin outage.
- No Coolify connector or authenticated deployment/service-log access is available in this session; the connected-browser context is also unavailable. The GitHub workflow contains only a `test` job, not a deployment job. Whether an external auto-deploy occurred after the merge is unknown; no deployment is claimed or was initiated here. GitHub repository rulesets query returned an empty list; classic branch-protection read returned 403, so current required-check enforcement could not be confirmed.
- PostgreSQL production backup, SELECT-only audit role, original users/sessions NDJSON archive and reconciliation are still absent. TK-BE-007 historical phone mapping and Upmind no-stored-password confirmation remain prerequisites before any migration. Full JWKS consumer inventory and log archive/restore evidence remain outstanding. No production migration or account changes.
- Google Drive connector remains `DISABLED_BY_ADMIN` / `NOT_AVAILABLE` / `installed=false`; no Drive read, write or sync is possible. No alternate provider was used.
- Operational limits honored: no email/OTP/SMS, RESET, purchase/payment, secret or verification-code entry, logout, production DB change, external send, deployment or cryptographic key operation. Matt's signature was not supplied or represented. This entry is attributed to GPT-6 and is not a cryptographic signature.

Status: **BLOCKED — NOT 100% LIVE VERIFIED.** Next: obtain authorized read-only Coolify service/deployment/log evidence and a working independent public probe path; then complete authorized PG backup/audits/archive reconciliation and the remaining owner gates. Do not weaken or bypass the SMTP no-send rule.

---

## 2026-12-11 — post-merge checkpoint

- Main received documentation-only PR #30 as merge commit `33dbf779888efefa0c77d9e2a830f0ce1975cca1` (parent `5070d2cee7f8aeb843b5880758f1f820d820b672`). Exact PR-head CI [48803222342](https://github.com/takatakca/takatakbackend/actions/runs/48803222342) SUCCESS.
- Exact post-merge main CI [48803509311](https://github.com/takatakca/takatakbackend/actions/runs/48803509311) was pending/in progress at this checkpoint; recheck before marking the merge commit's CI complete.
- No application source, runtime configuration or secrets were added by PR #30. An external/native Coolify auto-deploy hook cannot be inspected here, so current runtime state and whether a lockfile-only rebuild occurred remain unknown.
- Status stays **BLOCKED — NOT 100% LIVE VERIFIED** pending authorized Coolify/PG access, actual runtime SHA, verified backup and SELECT-only audits, archive reconciliation/TK-BE-007 owner decisions, controlled OTP/session test, SMTP evidence, full JWKS consumer inventory and log archive/restore proof.
- Google Drive remains unavailable (`DISABLED_BY_ADMIN`). Full record: `docs/ROTATION_LIVE_AUDIT_2026-12-11.md`.

---

## 2026-12-11 — current verified status

- GitHub `main`: `5070d2cee7f8aeb843b5880758f1f820d820b672`; exact push CI [#48801917643](https://github.com/takatakca/takatakbackend/actions/runs/48801917643) completed SUCCESS: credential guard, install, syntax, unit suite, disposable PostgreSQL session integration and Compose/three-health-route smoke.
- PR #29 changed `package-lock.json` and `WORKLOG.md` only; application source/runtime configuration files were not changed. Since the external/native Coolify auto-deploy trigger is inaccessible, whether the new lockfile has been rebuilt into LIVE is unknown until the runtime SHA/logs are checked. The direct high Nodemailer finding remains unresolved pending an authenticated SMTP handshake and reviewed major upgrade.
- Public health/live/ready/version/JWKS probes on 2026-12-11 yielded no origin response; local curl returned exit 6/HTTP 000 resolving `backend.takatak.ca`. This is a verification-environment limitation, not proof of a global outage. Current deployed SHA is unknown.
- **Status: BLOCKED — NOT 100% LIVE VERIFIED.** Coolify/log access, current release SHA, PostgreSQL backup and SELECT-only audits, original account archive reconciliation, owner TK-BE-007 decisions, controlled OTP/session acceptance, real SMTP receipt, complete JWKS consumer inventory, and log archive/restore proof remain outstanding.
- The owner runbook and precise closure sequence are in `docs/OWNER-RUNBOOK.md`; full 2026-12-11 evidence in `docs/ROTATION_LIVE_AUDIT_2026-12-11.md`.
- Google Drive remains inaccessible because its connector is disabled by the administrator. No Drive update or external email was performed.

---

## 2026-12-10 — current A–G evidence checkpoint

- Current GitHub main at review: `9fcfa12efb7ddda3b43424558fb70eaf70e996b8`; exact push CI run `48494234902` completed-success, including unit tests, PostgreSQL disposable integration and Compose smoke. Source SHA `1b42611a030d19ece1a69fcf5ab78d4cd876d9a9`, run `48320846964`, also completed-success. CI is not proof of current Coolify runtime.
- A refresh/logout source + disposable PostgreSQL CI passed; controlled LIVE customer flow not run. B E.164 code/tests exist; historical 0-prefixed archive mapping awaits owner decision and NDJSON counts. C AES-256-GCM encrypted legacy Upmind password remains reversible for unlinked users; not compliant with strict non-reversible requirement. D read-only aggregate audit scripts exist, but use application DB pool; no separate read-only audit role/connection and no LIVE audit. E Nodemailer SMTP TLS source + mocked tests pass; no real delivery receipt. F backend JWKS scan covers three repositories only; external Auth/partner/non-code consumers incomplete. G stdout/console logs only; no archive destination/retention/restore policy documented.
- Owner rules: PostgreSQL 16/Coolify only; SMTP/Nodemailer only; TAKATAK V1 is canonical identity; SMS/Twilio paused; do not retire legacy routes before consumer migration. Do not log secrets.
- Google Drive remains unavailable (`DISABLED_BY_ADMIN` per owner report); no Drive read/write occurred. Detailed evidence and prerequisites: `docs/FINALIZATION-A-G-2026-12-10.md`.
- Status: **BLOCKED — NOT 100% LIVE COMPLETE**. No authenticated Coolify/production PostgreSQL access, controlled live test identity, real SMTP receipt, archive files, full JWKS consumer confirmation or log archive decision. No production changes/deployment/email performed.

— ChatGPT

---

## 2026-12-08 current checkpoint

- `main` `8e3614626d847e720c0c62a0ae9291486c0f844c`; Backend CI #354 (`47986879495`) success.
- SMTP OTP uses Nodemailer with TLS; SendGrid SDK absent from package.json. Coolify SMTP variables are reported in operator notes but real delivery not independently verified.
- `main` is `7eea2d2` (PR #24: docs and owner-run scripts only, CI success; no runtime code change). Operator-reported live SHA `26f4e85` and health/JWKS checks are in merged PR #21. Current session cannot access public health URLs or Coolify control plane to independently repeat them.
- PR #22 scan found no backend JWKS consumer in three named TAKATAK repos; other external consumers remain owner-confirmation.
- PostgreSQL read-only audits, archive reconciliation, real customer session and SMTP delivery evidence remain open.

— Taktak

---

## Finalisation checkpoint — 2026-12-06

- Source task TK-BE-026 (Clerk parity session inventory/revocation) is complete in code and exact-SHA CI #308 succeeded at `2844d43936403505a5c6b867a1dbf305e6b02fb7`. WORKLOG marks this source task done. This does not imply LIVE deployment or customer UI integration.
- Competitor review: `docs/COMPETITIVE-REVIEW.md` documents Clerk and the implemented session-control parity. Remaining gaps: passkeys/WebAuthn, adaptive MFA, enterprise SAML/OIDC/SCIM, structured security audit logs and device-risk controls; these belong in canonical TAKATAK Auth where appropriate.
- LIVE backend host/SHA/health verified 2026-12-07: Coolify `takatakbackend`, `backend.takatak.ca` (DNS A created), true `d267e29` code live, `/health/*` green on both hosts; key rotation done (new pair `takatak-2026-12`, JWKS serves only the new kid). Still blocked: verified PostgreSQL backup/archive reconciliation, JWT-consumer migration, central Auth cutover, SMTP-only configuration verification, and live customer-session evidence. No production import, external send or purchase was performed.
- PostgreSQL 16 on Coolify remains the only approved database target. Do not reactivate MongoDB/Render instructions or claim 100% completion from CI.

— Taktak

---

# Project status — TAKATAK legacy backend

## Competitive parity increment — 2026-12-06

- Reviewed Clerk's official product documentation; see [COMPETITIVE-REVIEW.md](COMPETITIVE-REVIEW.md). The directly relevant gap was self-service session inventory/revocation: this service already stored PostgreSQL sessions but did not expose the owner-scoped controls.
- Implemented authenticated `GET /user/sessions`, `DELETE /user/sessions/:sessionId` and `POST /user/sessions/revoke-others`. Listing is limited to 50 active sessions, sorted by recent activity, marks the current session, and omits IP/refresh hashes. Revocation is owner/expiry scoped and takes effect through the existing DB-backed JWT middleware.
- Sensitive revocation additionally requires a server-verified session created in the last 10 minutes; refreshing does not extend the window. If expired, the client must sign in again. The existing middleware's DB lookup rejects a revoked session on its next protected API request.
- No schema migration, provider, paid plugin, purchase, external message or production database write is required for this feature. Code and regression tests are pushed; check exact-SHA CI.
- This is backend API support, not a completed customer UI integration or a verified LIVE deployment. Passkeys/MFA, enterprise SSO/SCIM, Organization RBAC and structured security audit logs remain unimplemented in this repository; see competitive review. Canonical identity and entitlements remain the TAKATAK master service.

## Cutover audit checkpoint — 2026-12-05, LIVE-only policy

- Earlier `main` SHA `dc2d9bcadca705a3131dca3d25b65c8e3efe2c88` passed exact-SHA CI [47593766782](https://github.com/takatakca/takatakbackend/actions/runs/47593766782). No production Coolify deployment or historical customer reconciliation was proven by that CI.
- Added **read-only** `npm run audit:cutover` to flag an empty PostgreSQL user table or absent `archive_import` receipt before a LIVE customer migration. It returns only schema version and aggregate counts (users, sessions, verified users and import receipts). It never executes a write, starts a schema, sends mail/SMS or contacts outside providers. `productionApproved` is **always false**: even a valid receipt needs manual reconciliation against authorized original archives.
- Added standalone tests and a disposable PostgreSQL integration check for failed rollback (no receipt), completed transactional import, and safe report contents. The true LIVE database and Coolify service were **not** contacted.
- Current policy: LIVE is the only target environment; **no purchases, externally sent communications, provider changes, or live data writes without explicit item-specific approval**. Ordinary GitHub commits and Drive continuity updates are documented, not represented as live deployment. Check exact-SHA CI after the final docs commit.


## Verified GitHub checkpoint — 2026-12-05

- `main` contained PostgreSQL/Coolify cutover merged from PR #8 at `9a46b35cf61a00946c4cb23309cf2a7b8661036c`; matching Backend CI run `47592685252` passed. This is **code/isolated Docker+PostgreSQL evidence**, not a verified live Coolify release.
- Hardened `scripts/audit-session-ttl.js` to detect a real ready/valid one-column plain btree index on `sessions."expiresAt"`, not an index merely named `sessions_expiry_idx`. The disposable PostgreSQL integration test now deliberately replaces the expected name with an index on `createdAt` (must fail the audit), then creates a differently named correct index (must pass).
- The CI syntax step was moved before database and Coolify Compose smoke checks, and now checks `models/relational.js`, `scripts/import-archive.js` and `integration/postgres-session.js`. An intermediate test failed because of literal backslash-newlines in an audit comment; fixed in `f2bc5eb2c314be2347beb3191fe57e5c4c55722a`. Verify the final matching-SHA CI after all docs are committed.
- GitHub issue [#7](https://github.com/takatakca/takatakbackend/issues/7) now tracks **Coolify PostgreSQL customer-data reconciliation, signed release, and production session evidence**; the former Render/MongoDB DNS error is retained as historical context.
- **Production not verified**: the actual target Coolify resource, restored historical accounts, rotated signing keys/consumers, and live `/health/*` + customer session remain unproven. No server, production data, credentials or signing keys were changed in this session.


## PostgreSQL production cutover — 2026-12-05

Matt selected self-hosted PostgreSQL on Coolify for this service. Use the current README and the PostgreSQL runbook below for operations. All earlier storage-provider instructions in this file describe superseded deployments.

The relational schema preserves account identifiers and session owners. Conditional SQL updates enforce OTP attempts/consumption, refresh rotation and Upmind leases. Coolify deployment and live revision require independent evidence.

— Codex pour Taktak.

## Current checkpoint — 2026-12-01 (source change on PR branch; production unverified)

- Signing keys load from `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` (host secret store; plain, `\n`-escaped or base64 PEM) through `utils/signingKeys.js`, used by session issue, refresh, auth middleware and JWKS. `PRIVATE_KEY_PATH` / `PUBLIC_KEY_PATH` remain as fallbacks, so existing hosts are unaffected. `npm run check:release` accepts either form and still rejects the exposed key.
- `cookie-parser` is installed and mounted in `index.js`; refresh through the real app works from cookies alone, with no bearer token.
- Re-verified on current main, already done by earlier work: SHA-256 refresh hashing with bcrypt fallback, `/auth/refresh` outside `authMiddleware`, `+1` normalization for 10-digit numbers, Upmind linking only on exact email + brand.
- Local Node 22: 99/99 tests. PR #20 (2026-12-07) removes `keys/private.pem` from the tree (CI green; merge pending a live-session test + consumer inventory); the old key stays compromised in Git history. Host confirmed: `backend.takatak.ca`, `d267e29` live.

Signature: Claude Code.

## Current checkpoint — 2026-11-07 (source integration; production unverified)

PR #1 is reconciled with current main behind the startup flag `TAKATAK_LEGACY_AUTH_RETIRED`. Only exact `true` enables retirement; absent/empty/`false`/`TRUE`/`1` preserve the current handlers. No production flag was set. Four public POST entry routes return uncached 410 when enabled; `/user/upmindClientId` returns 410 only after the existing JWT/session/user middleware. JWKS, refresh, logout and dashboard remain unchanged.

Local Node 22.23.4: **95/95 tests passed**, including 8 new HTTP cases proving default compatibility, explicit retirement without provider calls, active/revoked session checks and JWKS availability. Final remote exact-SHA CI remains a release condition; see the integration PR receipt.

No matching legacy backend/frontend application was found in the inspected Coolify VPS1/VPS2 application records. The legacy frontend references `https://takatak.onrender.com`; public health/version probes timed out. This does not prove a deploy or a deleted service. Render workspace selection, actual runtime SHA, issue #2 key rotation, MongoDB audits and real-provider cutover remain blocked. The newer V1 app at takatak.ca/tktk.ca is a separate release and must not be overwritten by the old frontend.

Signature: Codex — ChatGPT Work.

_Last verified: 2026-12-07 (GitHub code and CI only; main 100fcd1 CI success, run 47717252396, 114/114 locally; not a production release)_

## Repository and authority
- Repository: https://github.com/takatakca/takatakbackend
- Default publication branch: `main`; direct commits authorized in the project instructions.
- Stack: Node.js 22 (Dockerfile; `engines` >=20), Express 5, PostgreSQL 16 (self-hosted on Coolify; schema `takatak_backend`), JWT RS256, Upmind, legacy Twilio SMS and SMTP (Nodemailer, TLS only) OTP. Sections below dated before 2026-12 may still describe the earlier MongoDB/SendGrid design.
- Architecture boundary: this is a **legacy service**, not the TAKATAK master identity/customer authority. Keep company-level and product entitlements separate; never use this code to create a second shared CRM.
- Agent cooperation: `AGENTS.md`, `WORKLOG.md`, and active PRs remain authoritative. Do not duplicate PR #1.

## Implemented on main
- Short-lived access JWT, server-stored session ID and opaque refresh token (SHA-256, with bcrypt legacy verification compatibility).
- Atomic refresh rotation with explicit cookie/body credentials; refresh does not require a non-expired access JWT.
- JWT-protected routes additionally verify an unexpired, unrevoked, subject-matching MongoDB session **and** verified user; role/email come from DB, not bearer claims.
- Logout deletes only the active session belonging to the authenticated user.
- Cookie settings, configurable JWT public key for JWKS, startup DB readiness, exact-origin CORS, health endpoints and safe API-key middleware.
- Upmind dashboard reads its owner-linked client ID (schema field is select:false) and uses a private no-store response.
- Upmind auto-link no longer blindly accepts fuzzy first search result; mismatches are flagged for follow-up.
- Legacy OTP uses cryptographically secure six-digit codes and a database-timestamp-based 30-second login cooldown; phone normalization uses Canadian/US `+1` for 10-digit numbers and preserves explicit E.164 numbers. Historic incorrect `+234` records require verified migration.
- JWT `kid` is configurable through `JWT_KEY_ID` and matches the published JWKS identifier. The exposed signing key **has not been rotated**.
- `npm run check:release` performs an offline, secret-safe production configuration preflight. It cannot confirm live deployment and intentionally rejects the known exposed signing key.
- CI workflow `.github/workflows/backend-ci.yml` executes `npm ci`, `npm test`, and syntax checks.

## Latest hardening and CI evidence (2026-10-14)
- Refresh now validates the secret before looking up its user and signs a new access JWT **before** atomic refresh rotation, so a bad private key does not consume valid refresh credentials. Replay and race conditions are covered by `test/refreshController.test.js`.
- Legacy email OTP verification uses a MongoDB-atomic per-code attempt counter (maximum five) and consumes the hash through an atomic comparison, preventing concurrent successful reuse. Resending an OTP resets the counter; final retirement remains PR #1.
- The public `GET /health/version` endpoint returns a 40-character runtime commit SHA from `RELEASE_SHA`, `RENDER_GIT_COMMIT` or `GIT_COMMIT_SHA`, otherwise `null`. It does not prove a deployment by itself: compare its output against provider deployment records.
- Successful GitHub Actions `Backend CI` run `38626245863` validated commit `3051abed7bbbf10092cdb20cc3b33f81775030ea`, including the refresh and OTP attempt tests. Later documentation/CI changes need a matching-SHA run.

- JWKS now reads the currently configured public key per request instead of caching its PEM at module import; regression test checks a changed key is visible. A coordinated rotation is still mandatory before production acceptance.
- Expired email OTP cleanup now uses an update conditional on the **old hash and expiry**, so stale verification requests cannot erase a newer concurrent code.

## Latest legacy account-linkage and credential hardening (2026-10-14)
- Phone OTP verification explicitly selects `+upmindClientId` together with `+encryptedPassword`. Previously, the hidden stored Upmind association could be mistaken for an unlinked customer, risking duplicate provisioning.
- Successful email OTP verification already selects `+upmindClientId` through atomic consumption; both phone and email paths now preserve the existing owner association.
- When an Upmind client is already linked or matched by exact brand and email, the legacy temporary reversible `encryptedPassword` is cleared from the account record. AES-GCM ciphertext format remains compatible; the encryption secret is validated lazily as exact 32-byte hex and malformed ciphertext is rejected.
- Tests `test/legacyCredential.test.js` cover correct query projection, email OTP selection, reversible encryption format and cleanup of stale credentials. This does **not** eliminate temporary password storage for customers pending initial Upmind provisioning; the canonical TAKATAK Auth cutover remains necessary.

## Upmind paginated search correctness (2026-10-15)
- Customer search now requests successive Upmind `limit`/`offset` pages and requires a consistent, explicit `total` before automatic exact-email/brand linking or creation. A missing count, malformed payload, changed page total, truncated page, or search exceeding 100 results is treated as **inconclusive** and marked for review instead of silently assuming zero customers.
- Exact-email/brand matching rejects null, invalid, or malformed Upmind customer IDs. Newly created accounts must also return a valid client ID before association is saved.
- `test/upmind.test.js` adds pagination, malformed/empty distinction, ambiguous response, and invalid ID regressions. Tests mock provider responses; the live Upmind tenant/API contract and concurrent cross-worker provisioning still require provider-backed verification.

## Full mocked Upmind service flow and token exchange (2026-10-15)
- `test/upmindServiceFlow.test.js` exercises the actual `ensureUpmindClient` service with an injected mock HTTP client: malformed list searches never create customers; exact brand/email matches found on later pages link safely; wrong-brand results never auto-provision; complete zero-result searches can provision a new customer once with a valid returned ID. No production API requests or real customer credentials were used.
- `GET /user/upmindClientId` is authenticated and now returns `Cache-Control: private, no-store` for token responses, rejects missing/unconfigured or too-short `UPMIND_SECRET` with 503, and binds the short-lived (5-minute) token to the request's authenticated user. `test/upmindSession.test.js` verifies private cache policy, owner, expiry and negative paths.
- The 32-character minimum for the existing Upmind exchange secret is a new deployment prerequisite; verify secret presence and adequate length in the real host without copying its value to Git or logs.

## Tracked-secret CI prevention gate (2026-10-15)
- New `scripts/check-tracked-secrets.js` uses the Git index to check tracked files before `npm ci` in GitHub Actions. It blocks tracked `.env` credentials, private-key PEM headers, `.p12/.pfx` key containers and recognizable live token strings, without printing token material. `test/trackedSecrets.test.js` verifies these boundaries.
- PR #20 (2026-12-07) removed the blob pin: **any** file tracked at `keys/private.pem` now fails the build, and the file itself is removed from the tree by that PR. Rotation is complete (new pair `takatak-2026-12` live); the old key in Git history stays compromised forever. Do not commit replacement private material.
- The check is a targeted prevention layer, not a complete replacement for GitHub secret scanning or a substitute for rotating all previously exposed credentials.

## Upmind billing completeness and dashboard truthfulness (2026-10-15)
- Upmind orders, invoices and tickets now fetch all bounded pages via `limit`/`offset` and require consistent `data` and `total`. Missing/malformed or truncated billing responses do **not** become empty arrays silently; collection requests throw and the authenticated dashboard marks the integration unavailable, with unknown (`null`) counts.
- The user dashboard now reports `null`, not zero, for all billing summary counts when Upmind is **not linked**, as well as when unavailable. Numeric counts are returned only from fully validated upstream collections.
- New isolated mocked-HTTP tests: `test/upmindCollections.test.js` covers invoices on a second page, malformed data, a missing page, empty verified totals, client-ID rejection and bounded result sets. `test/userDashboard.test.js` checks linked-owner totals, unlinked accounts and integration errors without using production customer records.
- These are code/CI checks only. Real Upmind collection schema, large accounts and production tenant scoping still need authorized provider evidence before deployment.

## Concurrent Upmind provisioning protection (2026-10-15)
- Upmind customer creation now requires a per-user, atomic MongoDB provisioning lease before its remote POST. Each lease stores an opaque UUID and a two-minute expiry; competing backend workers are denied the create path, and only the current non-expired lease holder may commit the returned Upmind ID with a guarded update. The lease is released on completion or expires after interruption.
- `test/upmindProvisionLease.test.js` verifies atomic filters, expiry, ownership and guarded persistence. `test/upmindServiceFlow.test.js` verifies a losing worker cannot trigger a second remote POST. CI also syntax-checks `utils/upmindProvisionLease.js`.
- **Limit:** this prevents simultaneous creations for the same MongoDB user within this backend, not independent external systems creating the same Upmind email/brand, nor eventual-consistency races between sequential attempts. Confirm provider-level uniqueness/idempotency using an authorized test tenant before production enrollment.

## Upmind stale-search and uncertain-create safety (2026-10-16)
- Corrected a cross-worker race: the MongoDB lease is now claimed **before** searching for existing Upmind clients. A second worker cannot act on a stale previously empty search after another worker has linked or provisioned the account.
- Added a persistent `upmindProvisionAttemptedAt` marker, set through a lease-scoped atomic compare-and-set **before** any remote client-creation POST. If the provider times out or the worker crashes, later requests may locate/link an exact client but **must not POST another creation** on an empty search; they remain pending manual reconciliation. Successful exact linking clears the marker.
- Retry-state updates use lease-guarded MongoDB updates instead of saving potentially stale user documents. Mocked tests cover concurrent/late workers, uncertain POST followed by retry, successful reconciliation, and owner-only persisted state. These are not live provider tests.
- **Remaining caveat:** existing legacy records previously created without this marker and independent systems creating Upmind customers still need provider-side uniqueness/idempotency checks. A manual support workflow must reconcile uncertain attempts before resetting this marker.

## Atomic legacy OTP issuance and delivery order (2026-10-16)
- `/auth/login` and `/auth/resend-code` now reserve their shared 30-second SMS/email cooldown through one MongoDB-atomic `updateOne` on `lastOtpRequestedAt`. Concurrent login/resend calls for the same user cannot both request a provider send. Phone flow reserves the timestamp without modifying any email OTP hash.
- For email login/resend, a fresh cryptographically generated six-digit OTP's bcrypt hash, five-minute expiry, attempts reset and the cooldown timestamp are persisted atomically **before** SendGrid delivery. An email delivery failure returns HTTP 503 and does not undo the cooldown; the user can retry after 30 seconds.
- Registration now validates/normalizes email and phone, persists the new record and email OTP hash before SendGrid delivery, handles DB duplicate-key errors as HTTP 409, and returns HTTP 503 with a recovery instruction when the saved account's delivery fails. This preserves the existing legacy Upmind password staging for now; its retirement remains PR #1.
- New `utils/legacyOtpIssuance.js` and `test/legacyOtpIssuance.test.js`, updated `test/legacyLogin.test.js` and CI syntax checks; no real SendGrid/Twilio or production MongoDB used.

## Legacy phone identity collision safety (2026-10-16)
- Legacy MongoDB `Users.phone` is not a unique index. Previously SMS login, resend and verification relied on `findOne` and could select the wrong account when historic phone numbers were duplicated. `utils/legacyOtpAccount.js` now loads at most two candidates and rejects ambiguous accounts before a Twilio verification or issuing a session. All three phone OTP endpoints return HTTP 409 requiring identity review. Email-based OTP is unchanged.
- Added `npm run audit:phones` (`scripts/audit-legacy-phone-identities.js`), read-only counts of total accounts, distinct phone values, collision groups, affected accounts and presence of a global non-sparse unique `phone` index. Grouping stays in MongoDB; no actual phone numbers, identities or connection details appear in output. Mongoose automatic index creation is disabled during audit.
- `test/legacyPhoneCollision.test.js`, `test/legacyPhoneAudit.test.js` and adjusted legacy credential/login tests verify ambiguous identity blocking, no provider calls, bounded queries, audit aggregates and index detection. GitHub Actions completed successfully for code SHA `b7630a1f7add4a1b3af39b1aa3b9dd8e175030ec` in run `38942642798`.
- **Limit:** this fail-closed lookup does not prevent two concurrent new registrations from creating duplicate phone records because the existing schema has no unique phone index. Do **not** add the index before authorized database audit, verified backup, individually reviewed duplicate ownership and controlled deployment. Canonical Auth transition remains PR #1.

## Canonical legacy phone audit accuracy (2026-10-29)
- Read-only `npm run audit:phones` now canonicalizes a bounded set of historical formats inside MongoDB 4.4+ (`$replaceAll`, `$regexMatch`), including Canadian/US 10-digit values, explicit +1 numbers, and legacy bare +234 numbers. The aggregation groups **canonical** identities rather than raw string spellings, avoiding a false collision-free report for `514…` versus `+1514…` forms. Invalid/missing records are counted separately and always block a healthy finding.
- The aggregation exports only counters, never raw or canonical phone numbers. Its safeguards and unit test fixtures check invalid number counts, duplicate groups, and sparse/partial/compound/non-simple-collation index rejection. Code/tests SHA `617fa720f892b24e13e7d1b2df4a05bb98aa9fb3` passed [CI 40946001438](https://github.com/takatakca/takatakbackend/actions/runs/40946001438).
- No real MongoDB audit or index change was run. A successful code check does not establish the actual live MongoDB version, the absence of duplicates, ownership of historical +234 values, live provider keys or deployment.

## Not complete
- **Critical**: previously committed `keys/private.pem` in a public repository (history still holds it; never trust it again). Issue #2: https://github.com/takatakca/takatakbackend/issues/2. Rotation to the new pair is done (2026-12-07, PR #20 removes the file from the tree); consumer migration verification remains open.
- **Migration**: legacy auth endpoints continue to serve register/login/OTP until owner-approved PR #1: https://github.com/takatakca/takatakbackend/pull/1. Do not merge solely to achieve a "100%" mark.
- **Database**: production legacy `createdAt` TTL index may still delete sessions after 7 days. New read-only `npm run audit:sessions` identifies the required index changes; live production inspection/migration remains blocked until verified database access.
- **Production**: backend service confirmed (Coolify `takatakbackend`, `backend.takatak.ca`, `d267e29` live, health verified); customer-session evidence and provider cutover still unproven. CI is **not deployment**.
- **Architecture**: tenant-scoped identity claims, entitlements and canonical TAKATAK auth must be integrated with the designated platform, rather than added ad hoc to MongoDB.

## Verification
- GitHub Actions `Backend CI` succeeded for `main` SHA `6c357136744737a5d8d1a9a7ebcddcbe0f0bae80` (run `38623401862`). Later changes require a separate matching-SHA run.
- New code: workflow runs after the commits in this session must be checked individually. Do not call a queued or incomplete run successful.
- Testing currently mocks session authorization; no end-to-end production database, email, Twilio, Upmind or deployment verification has been performed.

See `TASK_QUEUE.md`, `AGENT_HANDOFF.md`, `DEPLOYMENT.md`, `DECISIONS.md` and `SECURITY-AND-RELEASE.md`.
