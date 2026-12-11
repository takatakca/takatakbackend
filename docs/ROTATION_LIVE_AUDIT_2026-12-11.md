## Post-merge continuity — 2026-12-11
- Documentation PR #30 merged to main as `33dbf779888efefa0c77d9e2a830f0ce1975cca1` (parent `5070d2cee7f8aeb843b5880758f1f820d820b672`). Exact PR-head CI [48803222342](https://github.com/takatakca/takatakbackend/actions/runs/48803222342) SUCCESS.
- Main push CI [48803509311](https://github.com/takatakca/takatakbackend/actions/runs/48803509311) was pending at the time this post-merge note was authored; its completed result must be checked separately.
- PR #30 was documentation-only; no application source, runtime config, secret or deploy control was changed. An external/native Coolify auto-deploy webhook could still react to GitHub push, but its configuration and result are inaccessible here. Therefore current production build/SHA state remains unknown pending authorized runtime/log access.

# TAKATAK Backend — live verification checkpoint
Date: 2026-12-11
Repository: `takatakca/takatakbackend`
Target: existing production service, PostgreSQL 16 on Coolify
Scope: read-only verification and documentation; no production mutation.

## Exact GitHub source and CI
- Current `main`: `5070d2cee7f8aeb843b5880758f1f820d820b672`.
- Exact main push CI: [Backend CI #48801917643](https://github.com/takatakca/takatakbackend/actions/runs/48801917643), completed SUCCESS on this SHA.
- The exact job completed the tracked-credential guard, `npm ci`, syntax checks, `npm test`, disposable PostgreSQL customer-session integration, and Compose/three-health-route smoke.
- Preceding main SHA `c95babef78739a1d8e43de3cd039a26229976274` also passed exact CI [#48711623415](https://github.com/takatakca/takatakbackend/actions/runs/48711623415).
- PR #29 was squash-merged as `5070d2c`; its exact PR CI [#48791286717](https://github.com/takatakca/takatakbackend/actions/runs/48791286717) passed. Its two changed files were `package-lock.json` and `WORKLOG.md`; `package.json` and application source were not changed. The non-forced production lockfile refresh reduced the reported production findings from 13 to 3 (critical 1→0, high 6→1, moderate 4→0). The remaining direct high Nodemailer advisory requires a major upgrade; keep it gated on a genuine SMTP handshake and a reviewed major-version change.
- The CI Compose smoke is an isolated test environment, not a Coolify production deployment receipt.

## Fresh public LIVE probes (2026-12-11)
Read-only GETs were attempted against:
- `https://backend.takatak.ca/health/live`
- `https://backend.takatak.ca/health/ready`
- `https://backend.takatak.ca/health/version`
- `https://backend.takatak.ca/auth/well-known/jwks.json`

The web verifier could not retrieve an origin response from any of the four URLs. Local read-only curl GETs also failed for all four with exit code 6, `Could not resolve host: backend.takatak.ca`, HTTP 000. This only proves that these verification environments could not resolve/reach the hostname; it does **not** prove a global DNS outage or origin failure. No status body, current runtime SHA or live JWKS `kid` was obtained.

The older operator-reported 2026-12-07 SHA `26f4e8565f3048ad1c74eaa22baca783fe76d5c0` remains historical evidence only. It does not prove that current main `5070d2cee7f8aeb843b5880758f1f820d820b672` is deployed. No authenticated Coolify panel/API or server logs were available, and no production deployment was initiated.

## Existing owner runbook and exact closure gates
The repository now contains:
- `docs/OWNER-RUNBOOK.md` — nine ordered closure steps.
- `docs/READONLY-DB-AUDIT.md` and `docs/READONLY-DB-AUDIT.sql` — aggregate/count-only PostgreSQL checks intended for a SELECT-only role.
- `docs/SMTP-CHECK.md` and `scripts/smtp-check.js` — SMTP/TLS handshake by default; the separate one-message test requires explicit environment flags.
- `docs/LIVE-AUTH-TEST-PROTOCOL.md` and `scripts/live-auth-check.js` — controlled test-account OTP, refresh, rotation and logout verification without printing credentials.

Still outstanding:
1. Authorized read-only access to the existing Coolify application and logs; confirm service/repository/branch, current deployed SHA, actual rollback target and live/ready/version/JWKS responses.
2. A verified PostgreSQL backup and a separate SELECT-only database role/connection; run the documented session, phone and cutover audits against the confirmed production database.
3. The authorized original NDJSON user/session archive and its aggregate preflight/reconciliation. No empty replacement identity store.
4. Matt's decision on ambiguous zero-prefixed historical phone numbers and disposition of the reversible legacy Upmind credential; no import, conversion, purge or account reset without an exact approved plan.
5. A controlled, non-customer test account and live OTP→dashboard→refresh→logout acceptance against the exact deployed SHA.
6. SMTP runtime handshake and a real receipt. **No email was sent in this continuation**, and the user expressly instructed not to send any email; the one-delivery step is therefore not performed.
7. Complete code and non-code JWKS consumer inventory, confirmation of the served key ID and compatibility with canonical TAKATAK V1 before removing any legacy verifier/fallback or retiring legacy auth.
8. Owner-selected log archive destination, access controls, encryption, retention/rotation, backup and a successful restore/availability proof.

## Google Drive availability
Plugin discovery reports Google Drive as `DISABLED_BY_ADMIN`, `NOT_AVAILABLE`, and not installed. No Drive connection or Drive file operation is available in this session; no claim of a Drive update is made.

## Safety and actions performed
- Read GitHub instructions, current handoff/status/queue/deployment/decision and owner-runbook documents, current PRs and issue #7.
- Verified the exact main CI and the PR #29 CI/merge receipt.
- Repeated public health/JWKS probes as read-only GETs.
- Updated issue #7 with the current checkpoint.
- No email or SMTP delivery, SMS, account login, account reset, database connection/write/import, Coolify mutation, deployment, provider action, purchase, deletion, or secret/key read was performed.
- No application source/runtime configuration was directly edited and no deploy action was initiated from this session. The external/native Coolify trigger is unverified, so the resulting LIVE runtime state remains unknown.

**Verdict: BLOCKED — NOT 100% LIVE VERIFIED.** Green main CI proves source/build/integration tests, not production release, customer-data reconciliation, mail delivery or live account acceptance.


## Revalidation — 2026-12-11 09:40 EST (GPT-6)

### PR #23 exact-head CI
- PR #23 is now CLOSED without merge. Its exact head remains `957c290d11fe87affcfc0fceb3430b315a840ca1`, base `f0c144511e32c9b62cbace07472fd21108510d17`. Exact PR CI [48685075374](https://github.com/takatakca/takatakbackend/actions/runs/48685075374) is now `completed/success`; the `test` job passed credential guard, `npm ci`, syntax, `npm test`, disposable PostgreSQL session integration and Compose/three-health-route smoke. Earlier cancellation run 48684970628 was superseded by this successful exact-head run. PR #23 was not merged; do not confuse its head with current main.

### Current main and exact CI
- Latest main commit verified from repository commit history: `3ac88be58bcc3852497992f1125da4541ea2e618` (documentation-only handoff alignment after PR #30 merge).
- Exact push CI [48804127838](https://github.com/takatakca/takatakbackend/actions/runs/48804127838) is `completed/success`. The test job passed setup, container initialization, checkout, credential guard, `npm ci`, syntax, unit suite, disposable PostgreSQL session integration, Compose/three-health-route smoke and cleanup.
- Previous main CI [48801917643](https://github.com/takatakca/takatakbackend/actions/runs/48801917643) and post-merge PR #30 commit CI [48803509311](https://github.com/takatakca/takatakbackend/actions/runs/48803509311) also completed success. All are CI evidence only, not proof of Coolify deployment or current production SHA.

### Fresh public GET attempts
- Retried read-only GETs to `https://backend.takatak.ca/health/live`, `/health/ready`, `/health/version`, and `/auth/well-known/jwks.json`.
- Web retrieval returned inaccessible for each URL, with no HTTP status/body. Local `curl` returned exit 6, HTTP 000, `Could not resolve host: backend.takatak.ca` for all four. `getent ahostsv4 backend.takatak.ca` returned no address (exit 2).
- This is limited to the current verification environments and is not evidence of global DNS failure or origin outage. No current live runtime SHA, response body, TLS observation or served JWKS `kid` was captured.

### Exact owner blockers and next action
- Issue [#7](https://github.com/takatakca/takatakbackend/issues/7) remains OPEN. No authenticated Coolify service/log access or PostgreSQL connection is available in this session; no runtime action is authorized/performed. Owner/admin must grant read-only Coolify/log access and a dedicated PostgreSQL SELECT-only role, provide a verified backup and original NDJSON archive, approve the controlled non-customer test account and SMTP test (no email sent under current instruction), decide TK-BE-007 phone/password dispositions, confirm partner/non-code JWKS consumers, and choose log archive/retention/encryption/access/backup/restore policy. Then follow `docs/OWNER-RUNBOOK.md`: verify exact deployed SHA, health/version/JWKS, PG audits/reconciliation and controlled OTP/session flow.
- Google Drive remains `DISABLED_BY_ADMIN` / `NOT_AVAILABLE`; no Drive read or write occurred. No Drive sync is claimed.
- No email, SMS, purchase, deployment, Coolify mutation, production DB access/write/import, secret/key read, account reset or data mutation occurred. SMS/Twilio remains paused.

**Verdict: BLOCKED — NOT 100% LIVE VERIFIED.** Passing PR/main CI does not replace production runtime, customer-account, SMTP or archive/restore evidence.
