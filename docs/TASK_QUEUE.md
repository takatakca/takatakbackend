## 2026-12-25 20:56 EST — queue after PR #43

No code task is left that can proceed without an operator or owner input.

| Priority | Who | Task | Done when |
|---|---|---|---|
| P0 | operator | Confirm the deployment of `main` | Coolify receipt for the build; `/health/version` equals the deployed SHA; `scripts/verify-rotation.js` 7/7 |
| P0 | operator | SMTP handshake on the runtime (TK-BE-008) | `node scripts/smtp-check.js` passes; it sends nothing |
| P0 | operator | PostgreSQL 16 backup, isolated restore, read-only audits | receipts recorded in issue #7 |
| P1 | owner | TK-BE-007 decisions and TK-BE-010 identity integration | written decision |

— signé : Claude Code (ÉCRAN 1, agent takatakbackend) · 2026-12-25 20:56 EST

## 2026-12-15 20:26 EST — recheck LIVE / CI #479 SUCCESS / NO-GO

Fresh read-only checkpoint; the latest operator receipt is [Issue #7 comment 7750023317](https://github.com/takatakca/takatakbackend/issues/7#issuecomment-7750023317), posted 16:13:57 EST:
- Operator reports four GET series from 16:07:49–16:12:31 EST: 32/32 health/version/JWKS requests returned HTTP 200 across the two backend hosts, and 8/8 anonymous dashboard GETs returned HTTP 401.
- All eight version observations still report runtime SHA `8e3614626d847e720c0c62a0ae9291486c0f844c`; public JWKS KID remains `takatak-2026-12`. The operator's verifier reported 6/7 at 16:08 and 16:12; exact revision equality is the only reported failure.
- Current main at this checkpoint is `21560f406da43d1b910d2febf3c5ecb9be1976b8`; exact compare from application-source baseline `02bb7debd52a7983688f2b7b125d50827a2f2f83` shows 16 commits ahead and changes to only five Markdown files: WORKLOG, AGENT_HANDOFF, DEPLOYMENT, PROJECT_STATUS and TASK_QUEUE. Current runtime SHA is 59 commits behind full main (compare result). Do not describe these 16 later commits as application code.
- Exact-main Backend CI #479 / run `49638654621` on `21560f4` completed SUCCESS at 15:23:51 EST. The single test job passed tracked-credential guard, npm ci, syntax, npm test, PostgreSQL 16 session integration, and local Compose stack + all three health routes. Workflow `.github/workflows/backend-ci.yml` has only the `test` job; it is not a production deployment.
- Backend PRs #33/#36/#37/#38/#39 remain OPEN/DRAFT/UNMERGED. Exact-head test checks: #33 `612cfe63` run `48812967963` SUCCESS (old base; SMTP gate unmet); #36 `ebc2c102` run `49265128503` SUCCESS with approval-router check NEUTRAL; #37 `9dd0f62c` run `49252121255` SUCCESS; #38 `e4039af0` run `49252688096` SUCCESS; #39 `9a9469e5` run `49246671734` SUCCESS. Branch checks are not production proof.
- Latest operator report says Coolify health returned 200 but resource details, file, and history returned 401 and requested operator sign-in; no new authentication attempt was made. No authorized active/rollback image digest, per-replica provenance, checkout SHA, `SOURCE_COMMIT`, PostgreSQL 16 volume identity or isolated restore receipt is provided.
- The operator mentions private archive `TakatakBackend-VPS2-21560f40.zip`, including a read-only Docker receipt, blank receipt template, 15-file comparison and 47 of 68 fingerprint combinations. The report explicitly says the Docker receipt was not executed on VPS2 and that `8e361462` and `c451e5dd` share the same sample. Exact ZIP was not found by the available conversation/Library search and no attachment/download URL was exposed in the comment. No active image identity may be inferred from the fingerprints.
- Fresh probe by this verifier at 20:26:17 EST: on `backend.takatak.ca` and historical Coolify sslip host, GET `/health/live`, `/health/ready`, `/health/version`, `/auth/well-known/jwks.json`, and `/user/dashboard` all failed before HTTP (curl exit 6 / HTTP 000, DNS resolution). Five pinned HTTPS attempts to historical VPS2 IP `209.145.49.63` with backend Host/SNI all failed connect (exit 7 / HTTP 000). Web reader could not open the six checked URLs. No fresh origin HTTP, SHA, KID or dashboard status was obtained; this is a verifier/network-path limitation, not proof of global DNS/origin outage.
- Google Drive remains `DISABLED_BY_ADMIN / NOT_AVAILABLE / installed=false`; no Drive read/write possible. Browser connector still requires its originating browser context. Coolify plugin search did not expose a Coolify connector. GitHub workflow file is CI-only; latest operator receipt says no backend GitHub deployment record was found.

**Disposition: NO-GO / NOT TAKATAK_DONE.** Outstanding hard gates: existing authorized read-only Coolify event/resource evidence (including 13:08:52–13:09:31 EST and subsequent replicas), exact checkout/`SOURCE_COMMIT`/active and rollback image digests, actual PostgreSQL 16 volume, verified backup + isolated restore, SELECT-only audits and original archive reconciliation, and an independent resolver-capable 7/7 public verifier against the exact approved main SHA with owner-confirmed KID. Keep all PRs draft/unmerged and do not deploy or alter production.

Attribution: GPT-6 / assistant-generated operational note; **not signed by Matt and not a cryptographic signature**. No deploy/redeploy/retry, reset, logout/login, password/code/secret entry, account change, DB access/mutation, email/OTP/SMTP/SMS, external send, purchase/payment, merge or provider change was performed.

### Exact next operator steps
1. Through the existing authorized Coolify session only, inspect application identity and events from 13:08:52–13:09:31 EST plus later replica events; capture checkout SHA, `SOURCE_COMMIT`, active and rollback image digests, deployment IDs, routing and PostgreSQL 16 volume.
2. Confirm a verified PostgreSQL 16 backup and restore on a separate isolated instance, then complete authorized SELECT-only audits and source archive reconciliation.
3. From a resolver-capable independent network, GET the four public endpoints plus anonymous dashboard, and require the rotation verifier 7/7 with exact full main SHA `21560f406da43d1b910d2febf3c5ecb9be1976b8` and independently owner-confirmed KID.
4. Keep PRs #33/#36/#37/#38/#39 open/draft/unmerged; no email, merge, deploy, or production changes under this instruction.

---

## 2026-12-15 15:20 EST — successor verification / NO-GO

Fresh read-only checkpoint. Latest positive operator evidence remains [Issue #7 comment 7748340620](https://github.com/takatakca/takatakbackend/issues/7#issuecomment-7748340620), posted 15:11:27 EST:
- Five direct probe series from 15:04:10–15:10:03 EST report 40/40 GETs for liveness, readiness, version and JWKS across the two backend hosts as HTTP 200; all 10 anonymous dashboard GETs returned HTTP 401.
- Ten version observations report runtime revision `8e3614626d847e720c0c62a0ae9291486c0f844c`; public KID `takatak-2026-12`. Full `main` was `44d142f5fd3cbff98870901f088764e2f504e159`, 53 commits ahead of runtime; the 10 intervening commits after application SHA `02bb7debd52a7983688f2b7b125d50827a2f2f83` are documentation-only. Rotation verifier was 6/7 at 15:04 and 15:10; exact SHA parity remains the sole reported failing check.
- The same operator report says Coolify resource details, queue and history returned HTTP 401; the operator sign-in was declined. No current active/rollback image receipt or isolated PostgreSQL 16 restore receipt was found; no SSH access was configured.
- The report mentions a private file `TakatakBackend-VPS2-44d142f5.zip` containing redacted measurements, a read-only Docker receipt and a receipt template; it says 20 Git fingerprints for 10 files and 11 local tests with simulated Docker passed. No VPS2 execution is attested. The named ZIP was not found in the accessible Library listing and no downloadable link/attachment was present in the issue comment, so its contents were not independently inspected here.
- Fresh independent GET attempts at 15:20:22 EST: five paths (`/health/live`, `/health/ready`, `/health/version`, `/auth/well-known/jwks.json`, `/user/dashboard`) on `backend.takatak.ca` and the historical Coolify sslip host all failed DNS resolution (`curl exit 6 / HTTP 000`). The same five requests pinned to historical VPS2 IP `209.145.49.63` using backend Host/SNI failed to connect (`curl exit 7 / HTTP 000`). No new origin HTTP response, SHA, KID or dashboard status was obtained. These are verifier-path limitations, not proof of global DNS or origin outage.

GitHub/CI:
- Rechecked branch `main`: `44d142f5fd3cbff98870901f088764e2f504e159`; compare from historical runtime SHA `8e3614626d847e720c0c62a0ae9291486c0f844c` reports 53 commits ahead.
- Exact current-main Backend CI #473 / run `49619235916` completed SUCCESS at 13:49:02 EST. The workflow contains only one `test` job (including disposable PostgreSQL 16 and local Compose/health smoke); it has no production deploy job. CI does not prove VPS2 deployment.
- PRs #33, #36, #37, #38 and #39 remain OPEN/DRAFT/UNMERGED. Exact-head test checks: #33 `612cfe63` run `48812967963` SUCCESS (older base; SMTP gate remains unmet); #36 `ebc2c102` run `49265128503` SUCCESS plus approval-router check NEUTRAL; #37 `9dd0f62c` run `49252121255` SUCCESS; #38 `e4039af0` run `49252688096` SUCCESS; #39 `9a9469e5` run `49246671734` SUCCESS. These are branch CI only. No PR merged.
- Browser connector still requires the originating browser context; no authenticated read-only Coolify session or Coolify-specific connector was available. The GitHub deployment-list endpoint was not available through the current GitHub fetch connector; the latest operator report says no backend GitHub deployment receipt was found.
- Google Drive plugin search again returns `DISABLED_BY_ADMIN / NOT_AVAILABLE / installed=false`. No Drive content was read or written.

No deploy/redeploy/retry, database access or mutation, secret/code/password entry, login/logout/reset, account change, email/OTP/SMTP/SMS, external send, purchase/payment, merge, or provider change was performed. Verdict remains **NO-GO / NOT TAKATAK_DONE** until an authorized read-only Coolify receipt, verified PostgreSQL 16 backup + isolated restore, and a fresh 7/7 public verification against the approved current main HEAD are obtained.

### Next operator sequence
1. In the already-authorized Coolify session, inspect resource/file/events read-only, especially 13:08:52–13:09:31 EST and subsequent replica events. Record source checkout, `SOURCE_COMMIT`, active/previous image digests, UUIDs, routing, PostgreSQL 16 volume and rollback target. Redact sensitive values.
2. Verify a PostgreSQL 16 backup and isolated restore before any promotion; no production writes/imports.
3. From a resolver-capable independent network, repeat four public endpoints plus anonymous dashboard and run the 7-check verifier against current main `44d142f5fd3cbff98870901f088764e2f504e159`, with owner-confirmed KID. Require 7/7 and exact runtime SHA.
4. Keep PRs #33/#36/#37/#38/#39 draft/unmerged under current no-email/no-deploy constraints. Do not trigger a release.

---

## 2026-12-15 13:45 EST — re-probe continuation / NO-GO

| Priority | Gate | Fresh evidence | Exact next action |
|---|---|---|---|
| P0 | Public HTTP health/readiness/version/JWKS | 13:44:34–13:45:31 EST: five GETs on backend.takatak.ca and five on the historically documented Coolify sslip host all failed before HTTP (curl exit 6 / HTTP 000). Web reader could not open either host. | Obtain a fresh operator-run GET-only receipt from a resolver-capable network or authorized runtime path; retain HTTP code, body, timestamp, host and response headers. |
| P0 | Runtime revision parity | Latest positive operator receipt [#7745837086](https://github.com/takatakca/takatakbackend/issues/7#issuecomment-7745837086) at 13:40:44 EST: 8 GET/200 across both backend hosts, but runtime remained 8e3614626d847e720c0c62a0ae9291486c0f844c. Verifier 6/7; exact SHA failed. | Confirm Coolify checkout, SOURCE_COMMIT, active image digest and deployed artifact before any promotion. Run verifier against the current approved branch HEAD and require exact SHA. |
| P0 | Dashboard unauthenticated gate | Last positive recorded 401 is in earlier 13:04 / 13:06 operator evidence. This pass could not establish a response. | Recheck GET /user/dashboard from the same network after public hostname access returns; expect 401 without credentials. Do not sign in or run a customer session test under this order. |
| P0 | Branch/code target | Application source remains 02bb7debd52a7983688f2b7b125d50827a2f2f83. Full main HEAD is now 4bf39c7e8e6b0fadf6d207e66d0d537447499885 due five Markdown-only commits. Current main push CI #468 / 49611378858 is completed SUCCESS. | Continue to distinguish source-code SHA from documentation-only branch tip. For release certification use the actual current approved main SHA and its provenance; do not silently ignore later docs commits. |
| P0 | Coolify provenance / rollback | Operator receipt says the deployment queue/history is 401 and the browser requires sign-in; no deployment receipt/image digest exists. Direct pinned request to historical VPS2 IP 209.145.49.63 failed before HTTP in this verifier. | Existing authorized operator inspects correct Coolify app in read-only mode: repository/branch, checkout, SOURCE_COMMIT, image digest, queue/history, active/previous images, rollback target and PostgreSQL volume. No duplicate release attempt. |
| P0 | PostgreSQL protection | Verified backup/restore, SELECT-only audits and archive reconciliation remain absent. | Verify PG16 backup and isolated restore; supply SELECT-only role and original users/sessions archives, then run documented read-only audits only. No import or database write. |
| P0 | JWKS and auth | Last positive KID was takatak-2026-12, but no KID or key response was obtained in this fresh pass; external consumer inventory and authenticated acceptance remain open. | Freshly verify valid JWKS, expected KID and old-key rejection from approved network; use owner-confirmed consumers. No key operation or customer login. |
| P1 | Google Drive continuity | Plugin currently DISABLED_BY_ADMIN / NOT_AVAILABLE / installed=false. | Update Drive mirror only after an authorized connector is available; verify by read-back. |

**Next operator step:** from the existing authorized Coolify session, inspect the backend resource and image history read-only, including the events around 13:08:52–13:09:31 EST referenced by the 13:40 handoff. Determine whether a release is in progress, compare source checkout with image digest and SOURCE_COMMIT, and verify the rollback image plus PostgreSQL volume/backup before any single approved promotion. Then obtain a fresh 7/7 receipt. Do not redeploy blindly.

---
---

## 2026-12-15 13:06 EST — successor continuation / NO-GO

| Priority | Gate | Current evidence | Exact closure action |
|---|---|---|---|
| P0 | Public backend SHA parity | Operator report 2026-12-15 13:01:59–13:03:44 EST: four required GETs returned HTTP 200; /health/version served 8e3614626d847e720c0c62a0ae9291486c0f844c, 43 commits behind source main 02bb7debd52a7983688f2b7b125d50827a2f2f83; verifier 6/7, revision check failed. | Inspect Coolify resource and running container; reconcile source commit, SOURCE_COMMIT, actual image digest, deployment event/log and rollback image. Do not redeploy blindly. |
| P0 | Coolify resource provenance | Coolify service health reportedly HTTP 200, but application deployment queue/history 401 and UI shows sign-in; GitHub deployment list empty. | Operator opens the already-authorized Coolify session and supplies a redacted read-only resource/deployment receipt for takatakca/takatakbackend, branch main, source/revision/digest, persistent PostgreSQL volume and rollback target. |
| P0 | PostgreSQL integrity | No verified PG16 backup/restore, dedicated SELECT-only role or production audit/archive reconciliation receipt. | Verify backup and isolated restore; supply SELECT-only role and authorized original users.ndjson / sessions.ndjson; run only documented read-only audits/preflight and reconcile aggregate ownership/counts. No importer or production writes. |
| P0 | Auth acceptance | Anonymous dashboard returned 401; no controlled customer dashboard/refresh receipt. | Use a non-customer test identity only after separate authorization. Current order prohibits OTP/email, login/logout, reset or account changes. |
| P0 | SMTP / PR #33 | PR #33 remains open/draft. No actual runtime handshake receipt; one real delivery is a separate merge gate. | Keep unmerged under the no-email order. Only perform the no-send handshake after authorized read-only runtime access; delivery needs distinct future permission. |
| P0 | JWKS migration | Public KID reported as takatak-2026-12; full non-code/partner consumer list and migration receipts are not confirmed. | Obtain owner-supplied consumer inventory, match each consumer to live KID, then separately authorize any retirement/rotation. |
| P1 | TK-BE-007 | Real archive counts, zero-prefixed phone policy and Upmind no-stored-password confirmation absent. | Make per-record decisions from real aggregate evidence; preserve backups; no inferred 0 → +234 conversion or password purge. |
| P1 | Operational logs | No destination/retention/encryption/backup/restore receipt. | Owner selects destination and policy; test restore before sign-off. |
| P1 | Drive continuity | Current plugin discovery says Drive DISABLED_BY_ADMIN / NOT_AVAILABLE / installed=false; prior 13 Dec note reports a temporary re-enable in a different session. | Make no Drive claim until an authorized Drive connector is available and a post-write read-back succeeds. |

**Main code baseline at start:** 02bb7debd52a7983688f2b7b125d50827a2f2f83; Backend CI #422 / [49099607259](https://github.com/takatakca/takatakbackend/actions/runs/49099607259) completed SUCCESS (CI only). The four draft PRs #36–#39 and SMTP PR #33 remain unmerged. Exact-head CI: #36 [49265128503](https://github.com/takatakca/takatakbackend/actions/runs/49265128503), #37 [49252121255](https://github.com/takatakca/takatakbackend/actions/runs/49252121255), #38 [49252688096](https://github.com/takatakca/takatakbackend/actions/runs/49252688096), #39 [49246671734](https://github.com/takatakca/takatakbackend/actions/runs/49246671734), #33 [48812967963](https://github.com/takatakca/takatakbackend/actions/runs/48812967963): all reported completed SUCCESS for their specific PR heads, not production deploys. Keep all drafts untouched.

**Next operator gesture:** open the existing authorized Coolify session and inspect the single resource sourced from takatakca/takatakbackend / main in read-only mode. Return a redacted receipt with checked-out commit, configured source SHA, active image digest, current and rollback deployments, PostgreSQL volume identity and clean deployment logs. Resolve source/image provenance and backup/restore first; only then consider a separately authorized promotion and require 7/7 exact-SHA verification.

---
---

## 2026-12-13 UTC — Next verification

Compare the release on Coolify with the merged commit, check the public routes again and confirm the private dashboard and refresh using a controlled authenticated session. Keep real email, SMS, logout, historical phone conversion, archive import and resets out of this verification. Backup and read-only reconciliation, external key consumers and a provider-backed Upmind check remain open.

Signed by Codex, 2026-12-13 UTC.

---

## 2026-12-12 13:55 EST — updated LIVE blockers (GPT-6)

| Priority | Task | Exact closure evidence | Current state |
|---|---|---|---|
| P0 | Verify actual Coolify deployment | Authorized read-only service/repo/branch/deployed SHA/rollback target and clean deployment logs; live health/version/JWKS responses tied to approved SHA/KID | BLOCKED: no Coolify API/access; this verifier's four GETs fail pre-HTTP due local DNS resolution; external deploy/auto-deploy status unknown |
| P0 | Production PostgreSQL and historical-account reconciliation | Verified PG16 backup, dedicated SELECT-only role, audit:sessions/phones/cutover reports, original users/sessions NDJSON archive preflight and reconciled counts/ownership | BLOCKED: inputs/access absent; no migration or write |
| P0 | SMTP dependency gate (PR #33) | No-send TLS/AUTH handshake PASS on actual SMTP runtime; then one real delivery receipt with separate item-specific Matt authorization | BLOCKED: no runtime access; no email permitted. Keep PR #33 draft/unmerged |
| P0 | Controlled auth acceptance | Controlled non-customer test identity and approved live flow on verified SHA; OTP/dashboard/refresh/logout evidence | BLOCKED: OTP delivery prohibited; no reset/logout performed |
| P0 | Signing-key/JWKS consumers | Full code/non-code/partner consumer inventory, independently approved KID, live JWKS match and migration receipt | BLOCKED: consumer list and live JWKS unavailable; do not remove fallback or retire legacy routes |
| P1 | TK-BE-007 migration decisions | Real archive/database counts; per-record 0→+234 mapping with zero collisions; Upmind confirms random initial password flow; backup before any reversible-password purge | BLOCKED: archive, database and written provider confirmation absent |
| P1 | Operational log retention | Owner-selected destination, retention, encryption, least-privilege access, backup and tested restore receipt | BLOCKED: no destination/policy/restore evidence |
| P1 | Google Drive continuity | Administrator re-enables Google Drive connector, then authorized read/write and sync receipt | BLOCKED: connector `DISABLED_BY_ADMIN`, installation `NOT_AVAILABLE` |
| P1 | Main branch protection | Confirm and enforce required Backend CI check through authorized repository administration | UNKNOWN: repo rulesets list empty; classic protection endpoint returns 403 in this connector |

Current main parent SHA for this checkpoint: `6972dc5446df564f8429761833c1bbd43ebe17e7`; exact post-merge Backend CI [#419](https://github.com/takatakca/takatakbackend/actions/runs/49012163514) SUCCESS (129/129 unit tests; PG16 1/1; Compose smoke). PR #34 is merged; PR #33 remains draft. CI is not a production deployment receipt. Follow `docs/OWNER-RUNBOOK.md` and preserve all no-send/no-reset restrictions.

---

## 2026-12-11 — post-merge note

- Documentation PR #30 is merged as `33dbf779888efefa0c77d9e2a830f0ce1975cca1`; its exact PR CI [48803222342](https://github.com/takatakca/takatakbackend/actions/runs/48803222342) passed. The push CI for this merge [48803509311](https://github.com/takatakca/takatakbackend/actions/runs/48803509311) was pending at this checkpoint; verify its completed result.
- This does not close any live task below. Current runtime SHA, Coolify auto-deploy state, private PostgreSQL audits, archive reconciliation, real SMTP receipt, controlled-account acceptance, JWKS inventory and log retention/restore remain owner/runtime gates.

---

## 2026-12-11 — current LIVE continuation blockers

| Priority | Owner/runtime task | Exact closure evidence |
|---|---|---|
| P0 | Coolify deployment identity | Authorized read-only service/log access; actual service/repo/branch; deployed SHA matches approved main; live, ready, version and JWKS responses; rollback target |
| P0 | PostgreSQL readiness and account reconciliation | Verified backup; SELECT-only database role; session/phone/cutover audits; original NDJSON aggregate reconciliation; no empty identity replacement |
| P0 | Controlled authentication acceptance | Authorized test account; live OTP receipt; dashboard → refresh rotation → logout all pass on the verified SHA |
| P0 | SMTP | No-send TLS/AUTH handshake PASS, then a real authorized receipt when explicitly permitted; no email sent under the current user instruction |
| P0 | Signing-key/JWKS consumers | Full code and non-code inventory, live key ID and canonical TAKATAK V1 compatibility; do not remove fallback or retire legacy auth prematurely |
| P1 | TK-BE-007 legacy data decisions | Owner decision on ambiguous zero-prefixed numbers and reversible Upmind credentials; backup, counts and an approved reversible migration plan |
| P1 | Operational log retention | Owner-selected archive, encryption, least-privilege access, retention/rotation, backup and restore receipt |
| P1 | Google Drive continuity | Administrator must re-enable the Google Drive connector before a Drive note can be read or updated; no substitute service selected |

Current main `5070d2cee7f8aeb843b5880758f1f820d820b672`; exact CI [#48801917643](https://github.com/takatakca/takatakbackend/actions/runs/48801917643) SUCCESS. CI is isolated build/test evidence, not production deployment proof. Follow `docs/OWNER-RUNBOOK.md`; full probe record in `docs/ROTATION_LIVE_AUDIT_2026-12-11.md`.

---

## 2026-12-10 A–G LIVE closure blockers (current)

| Item | Current status | Closure evidence required |
|---|---|---|
| A | Source + disposable PostgreSQL CI pass; LIVE untested | Controlled test user: real email OTP → dashboard → refresh → logout on verified Coolify SHA |
| B / TK-BE-007 | Normalizer tests pass; archive policy pending | Owner-approved 0→+234 mapping and reversible-password disposition; aggregate archive preflight and reconciliation |
| C | Legacy AES-GCM reversible field remains | Owner-approved migration to canonical Auth and proof no recoverable password remains |
| D | SELECT audit scripts exist, but no isolated audit connection | Dedicated PostgreSQL SELECT-only role/connection; authorized production backup; audit:cutover, audit:phones, audit:sessions receipts |
| E | SMTP source and mocked tests pass | Actual SMTP test delivery receipt from verified runtime; no Gmail API substitute |
| F | Three-repository scan only | Complete code and non-code JWKS consumer inventory, owner confirmation and migration receipts |
| G | No log archive target/policy in compose/source | Owner-selected archive destination, retention, access controls, encryption, rotation and restore proof |

Drive unavailable (`DISABLED_BY_ADMIN` per owner report). Keep PostgreSQL/Coolify and SMTP-only. TAKATAK V1 is canonical; SMS/Twilio paused; no legacy auth retirement before migration. See `docs/FINALIZATION-A-G-2026-12-10.md`. Project is not complete until all closure evidence exists.

---

# Task queue — TAKATAK backend

## PostgreSQL production cutover — 2026-12-05

Matt selected self-hosted PostgreSQL on Coolify for this service. Use the current README and the PostgreSQL runbook below for operations. All earlier storage-provider instructions in this file describe superseded deployments.

Current release tasks: verify the PostgreSQL CI, identify the dedicated Coolify resource, reconcile existing account data, and capture all three production health responses and a customer session receipt. Prior Atlas tasks are cancelled.

— Codex pour Taktak.
_Last review: 2026-11-07. Newest authoritative progress is in WORKLOG.md._

| ID | Priority | Status | Work | Definition of done |
| --- | --- | --- | --- | --- |
| TK-BE-001 | P0 | rotation done 2026-12-07; removal PR #20 merge pending live-session test + consumer inventory | Rotate compromised RSA signing key (issue #2); owner-held steps and agent follow-ups in `docs/KEY-ROTATION.md`; removal in PR #20 | New secret not in Git; all verifiers migrated; old key rejected; verified token/logout/JWKS behavior |
| TK-BE-002 | P0 | blocked: production selection | Identify the actual production hosting service, settings and URL; verify deployed SHA | Service+branch verified, runtime config inspected without exposing secrets, deployment/health logs clean |
| TK-BE-003 | P0 | default-OFF source gate tested; activation blocked | Reconcile PR #1 without shutting down legacy consumers; retire only with exact startup flag after migration | Exact candidate/main CI green; confirmed host and consumers migrated; coordinated key rotation; owner-authorized cutover and live auth smoke checks; signed release receipt |
| TK-BE-004 | P1 | PostgreSQL audit hardened; real database read access pending | Run read-only `npm run audit:sessions` against the verified Coolify PostgreSQL schema | Confirm a valid ready btree for `sessions."expiresAt"`; legacy MongoDB TTL/index migration is superseded |
| TK-BE-005 | P1 | completed for legacy scope | Harden DB-backed JWT session and dashboard; test key ID against JWKS | Prior CI green; real multi-tenant integration and production migration tracked separately |
| TK-BE-006 | P1 | pagination/id validation coded; live provider evidence pending | Verify Upmind client association belongs to correct brand/tenant | Complete limit/offset search with consistent total and valid IDs tested; real API contract and cross-worker provisioning reviewed; no duplicate/cross-brand leaks |
| TK-BE-007 | P1 | archive preflight added (`npm run check:archive`); decision recorded 2026-12-11 in docs/DECISIONS.md (apply after real archive+DB numbers) | E.164/+1 correction, crypto-random OTP and 30-second cooldown are done; reversible password storage and historic +234 / 0-prefixed numbers need decisions | Owner runs `check:archive` on the real archive, decides the 0-prefixed number mapping and the end of reversible password storage; then import on the authorised target and reconcile counts |
| TK-BE-008 | P1 | Compose/Dockerfile/CI ready; actual Coolify release pending | Verify controlled Coolify deployment, rollback and committed SHA | Match connected service/branch, persistent PostgreSQL volume, customer data import, rotated secrets, public health and customer session receipts |
| TK-BE-009 | P2 | source complete (verified on main 9f5db43/2823ceb: `npm run test:postgres` 1/1 on a disposable PostgreSQL 16, runs in CI); live provider checks pending | Test isolated customer sessions on PostgreSQL and verify real deployment | `npm run test:postgres` exercises archive import, OTP, Upmind lease, dashboard, refresh/logout; provider-backed live acceptance and a real deployment receipt remain owner-gated (TK-BE-002) |
| TK-BE-010 | P2 | pending | Fully tenant/product-scoped platform integration | Canonical TAKATAK Auth, entitlements, merchant segmentation and audit behavior proven via integration contract |
| TK-BE-011 | P1 | completed | Introduce secure refresh rotation, CORS/health, CI and legacy notes | Commits and previous successful GitHub Actions runs on main |
| TK-BE-013 | P1 | coded; latest CI pending | Add release configuration preflight rejecting leaked RSA key, mismatched key pairs and unsafe CORS | `npm run check:release` and unit tests pass for latest main SHA; external secret rotation and deployment verified separately |
| TK-BE-014 | P1 | completed in code; live deployment pending | Expose runtime revision via `/health/version` with strict SHA validation and test | CI green and provider SHA corroborated after actual deployment |
| TK-BE-015 | P1 | completed for legacy OTP; cutover pending | Atomically enforce five failed email OTP attempts and single-use consumption | New tests green; canonical Auth migration/retirement still required |
| TK-BE-016 | P1 | completed in code | Sign refresh JWT before token rotation, reject replay and racing updates | New test scenarios green and runtime live path later verified |
| TK-BE-017 | P1 | coded; CI/live Upmind validation pending | Preserve hidden Upmind linkage in legacy phone OTP; delete transient reversible credential once client linked | Tests pass for final main SHA, no duplicate Upmind client on live sign-in, old encrypted secrets cleared on linked accounts |
| TK-BE-018 | P1 | coded; CI green on PR #20 (`test` success) | Prevent newly tracked secrets or replacement private keys on main | Tracked file gate and tests pass for exact latest SHA; any file at `keys/private.pem` now fails the build (blob pin removed in PR #20); key rotation #2 done except consumer verification |
| TK-BE-019 | P1 | lease-before-search and create-attempt barrier coded; CI and real tenant verification pending | Prevent stale-search, concurrent and uncertain retry Upmind duplicate provisioning | Exclusive lease before lookup; durable pre-POST attempt marker; later empty searches cannot POST again; exact reconciling match clears marker; provider uniqueness/idempotency validated in authorized environment |
| TK-BE-020 | P1 | completed in source on PostgreSQL (atomic cooldown, concurrent-request test in the PostgreSQL integration); live provider checks pending | Make legacy SMS/email OTP cooldown atomic and send email only after hash persistence | Concurrent requests share one database-level cooldown; email code saved before sending; registration saved before SendGrid; real Twilio/SendGrid contract and canonical Auth cutover pending |
| TK-BE-021 | P1 | superseded by the PostgreSQL schema (`users.phone` is UNIQUE and CHECKed as E.164); ambiguous-number handling kept and tested | Prevent SMS OTP from authenticating arbitrarily across duplicate legacy phone accounts | Duplicates can no longer be stored; the archive import must surface any legacy duplicate or non-E.164 phone for owner review instead of silently merging it |
| TK-BE-022 | P1 | PostgreSQL `audit:phones` implemented and covered in the integration test; live run blocked | Report invalid or duplicate phones without PII | Read-only counts of invalid phones and the unique constraint; run on the authorised Coolify PostgreSQL before launch (owner access) |
| TK-BE-023 | P0 | env keys live on Coolify (`d267e29`, `backend.takatak.ca`); consumer verification pending | Load signing keys from host environment; rotate compromised legacy pair on actual Coolify service | New pair live (kid `takatak-2026-12`), JWKS serves only the new kid, old-token 401 probes pass; JWT-consumer re-fetch verification still open; do not claim production safe or reinsert keys in Git |
| TK-BE-024 | P1 | code and disposable PostgreSQL regression added; final main CI/live audit verification pending | Verify PostgreSQL sessions expiry index by actual indexed column and index validity, not name | Audit rejects wrong-column index even when named sessions_expiry_idx; accepts correct differently named ready btree; check exact-SHA CI and run read-only audit on authorized Coolify PostgreSQL before launch |
| TK-BE-012 | P1 | completed | Establish five-document handoff process | `PROJECT_STATUS`, `TASK_QUEUE`, `AGENT_HANDOFF`, `DEPLOYMENT`, `DECISIONS` committed in docs |
| TK-BE-025 | P1 | source/test added; exact SHA CI pending; LIVE DB audit blocked | Add read-only cutover evidence for PostgreSQL customer archives | `npm run audit:cutover` reports aggregate users/sessions/verified users/archive receipts, requires users plus receipt for manual reconciliation, never claims production approval; run on confirmed authorized LIVE target and reconcile archival counts/ownership prior to routing customer traffic |
| TK-BE-026 | P1 | code and regression tests pushed; exact-SHA CI pending; LIVE release blocked by issue #7 | Add self-service active-session inventory and revocation parity | Authenticated owner can list up to 50 active sessions, revoke one other session, or revoke all other sessions; current session preserved; cross-owner access rejected; recent-authentication gate (10 minutes, refresh does not extend) on revocation; no IP/refresh hash exposed; exact-SHA CI green and API consumer integration documented |

## Work rules
Choose the highest-priority task that can be completed safely with current access. Document blocked work, continue unrelated tasks, preserve active PRs. Do not deploy or rotate credentials into an unconfirmed environment. Production criteria: functionality, access checks, CI, deployed SHA and runtime health; no fabricated "100%" claim.

## 2026-11-07 continuation

Local Node 22: 95/95 tests passed. Complete exact-SHA remote CI/merge receipt first. Production activation stays blocked; no app/source merge is proof that consumers migrated. Signed BEFORE/DURING/AFTER notes belong in GitHub and the authorized Drive ledger.

Signature: Codex — ChatGPT Work.
## 2026-12-14 01:14 EST — session inventory pagination
| Priority | Task | Exact closure evidence | State |
| P1 | Make every active session visible beyond the first 50 | Exact-head CI green; UI consumes `hasMore` / `nextCursor`; page-boundary tests cover >50 records and timestamp ties | Draft branch `fix/session-inventory-pagination-20261214`; CI/review pending |
| P0 | Verify actual production deployment | Authorized Coolify service/runtime SHA/rollback receipt and public health/version/JWKS responses tied to approved SHA/KID | BLOCKED; no authenticated read-only runtime receipt |
| P0 | Production PostgreSQL and historical-account reconciliation | Verified PG16 backup + isolated restore, SELECT-only audits and original archive/account/session reconciliation | BLOCKED; no production DB access or archive |
| P0 | Controlled authentication acceptance | Separately authorized non-customer Google/email-code session journey on verified SHA | BLOCKED; no OTP/email permitted in this task |
| TK-BE-026 | P1 | code/tests on open draft PR #39; exact-head CI SUCCESS at `924244cb201e613837f782f67b477111ee86c311` (140/140 unit; PostgreSQL 16 integration 1/1); not merged or LIVE; release blocked by issue #7 | Add self-service active-session inventory and revocation parity | Authenticated owner can list up to 50 active sessions, revoke one other session, or revoke all other sessions; current session preserved; cross-owner access rejected; recent-authentication gate (10 minutes, refresh does not extend) on revocation; no IP/refresh hash exposed; exact-head CI green; downstream API consumer integration and production deployed-SHA/health proof still required |
