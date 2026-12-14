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

## 2026-12-13 UTC — Next verification

## 2026-12-13 — Public verification continuation

P0 runtime proof remains blocked: main 02bb7debd52a7983688f2b7b125d50827a2f2f83, CI #422 green, but the four public GETs cannot resolve from the current verifier (curl exit 6 / HTTP 000; getent exit 2) and no Coolify service/log access is available. Latest operator receipt #7664106943 still reports runtime 8e3614626d84, before current main. Next exact action is an authorized read-only Coolify service/deployment receipt plus public /health/version and JWKS evidence from a resolver-capable network; do not redeploy blindly.

JWKS inventory: public GitHub code scan expanded to mimt, mimtcaapp, CRYPT4, LIVEID-TAKATAK, knowledgeAI and older frontends/apps. Findings and limits are in docs/KEY-ROTATION.md. Private runtime issuer/JWKS variables, partner and non-code consumers still need owner confirmation. Keep the keys/public.pem retired-key denylist; current main has no bundled public-key runtime fallback.

PR #33 remains draft/open. No SMTP handshake or email under the no-email instruction. Drive remains DISABLED_BY_ADMIN / NOT_AVAILABLE. Other P0 backup/archive/SELECT-only DB audits and controlled auth acceptance remain blocked by missing authorized inputs. Preserve no-reset/no-purchase/no-payment/no-external-send rules.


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
