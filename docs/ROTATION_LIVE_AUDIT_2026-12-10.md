# TAKATAK backend — verified LIVE blocker audit
Date: 2026-12-10 (18:21–18:30 EST)
Repository: takatakca/takatakbackend
Scope: documentation-only continuation; no production mutation.

## GitHub source and CI
- Default branch at verification: `main`, HEAD `f0c144511e32c9b62cbace07472fd21108510d17`.
- Current HEAD CI: [Backend CI run 48653409098](https://github.com/takatakca/takatakbackend/actions/runs/48653409098), completed SUCCESS on the exact HEAD.
- The current HEAD follows documentation-only commits; the preceding application-source checkpoint is `1b42611a030d19ece1a69fcf5ab78d4cd876d9a9`, with [Backend CI run 48320846964](https://github.com/takatakca/takatakbackend/actions/runs/48320846964) completed SUCCESS.
- No open pull requests were present at the start of this review. Issue [#7](https://github.com/takatakca/takatakbackend/issues/7) remains OPEN; last updated 2026-12-10 15:34 UTC. It requires verified Coolify deployment, PostgreSQL account/session reconciliation, a verified backup, signing-key/consumer confirmation and controlled customer-session evidence.

## Independent public LIVE probes
Read-only GETs were attempted against:
- `https://backend.takatak.ca/health/live`
- `https://backend.takatak.ca/health/ready`
- `https://backend.takatak.ca/health/version`
- `https://backend.takatak.ca/auth/well-known/jwks.json`

The web retrieval tool returned an internal inaccessible response for all four URLs. A separate local `curl` GET to the three health endpoints returned exit code 6, `Could not resolve host: backend.takatak.ca`, HTTP 000. This is evidence that the verification environment could not resolve/reach the hostname; it is **not** proof of a global DNS outage or origin failure. No response body or live SHA was obtained.

The prior operator-reported receipt from 2026-12-07 identifies runtime SHA `26f4e8565f3048ad1c74eaa22baca783fe76d5c0`; this is historical evidence and does not prove that the current `main` HEAD is deployed. The current main HEAD is `f0c144511e32c9b62cbace07472fd21108510d17`.

## Remaining LIVE closure gates
1. Authorized, authenticated access to the existing Coolify application and logs to establish service, branch, domain, runtime revision and rollback target.
2. Authorized PostgreSQL 16 read-only role/connection and verified backup; reconcile original user/session archives before any traffic or import. No empty replacement account store.
3. Owner-approved archive mapping for ambiguous zero-prefixed phone numbers and disposition of the reversible legacy Upmind credential. No data rewrite or deletion without a separate approved migration plan.
4. An authorized controlled test identity and genuine SMTP/Nodemailer delivery receipt, followed by OTP → dashboard → refresh → logout against the verified deployed SHA. SMS/Twilio remains paused.
5. Full JWKS consumer inventory, including non-code/partner consumers, and confirmation of the currently served key ID before any legacy fallback or retirement change.
6. Owner-selected log archive target, retention, encryption, access policy, backup and restore proof.

The source/CI result is not production acceptance. Keep PostgreSQL/Coolify as the approved target, SMTP/Nodemailer as the only email transport, TAKATAK V1 as canonical identity, and legacy auth enabled until consumer migration and account/session reconciliation are proven.

## Key material
The repository's current `keys/` directory listing contains only `public.pem`; no private-key file was present in the current tree listing. The documented 2026-12-07 operator rotation receipt and key ID remain historical until live JWKS/rotation probes can be independently repeated. No key file or secret value was read.

## Competitive checkpoint
The existing direct competitor review remains Clerk. Its official documentation was checked again on 2026-12-10:
- session lifetime and multi-session controls: https://clerk.com/docs/guides/secure/session-options
- step-up/reverification, including session revocation (10-minute default): https://clerk.com/docs/guides/secure/reverification
- MFA/device protections: https://clerk.com/docs/guides/protect/sign-in-security/overview
- Organizations, roles and permissions: https://clerk.com/docs/guides/organizations/overview and https://clerk.com/docs/guides/organizations/control-access/roles-and-permissions

The backend's owner-scoped session inventory/revocation and 10-minute recent-authentication gate are already implemented in source. Passkeys/MFA, organization/entitlement administration and durable security audit logs remain gaps for the canonical TAKATAK identity layer; do not create a second identity authority or enable a paid/external provider from this review.

## Actions and limits in this continuation
- Read GitHub instructions, worklog, handoff, status, task queue, deployment, decisions, key-rotation and competitive-review notes; checked open PRs, latest commits, CI runs, issue #7 and its owner comments.
- No Drive connector was available in this session; the repository's existing note says Drive is disabled by the administrator.
- No code changes, production DB access/write/import, Coolify access, environment changes, secret reads, provider changes, SMS/email sends, purchases, data deletion, deployment or live customer tests were performed.
- This audit is not a completion certificate. Do not prepare or send a `TERMINÉ` closure notice until all LIVE gates above have independently verified evidence.


## Revalidation update — 2026-12-10 18:35 EST (GPT-6)

### Exact CI rerun/readback
- Re-fetched GitHub Actions run [48653409098](https://github.com/takatakca/takatakbackend/actions/runs/48653409098) for main SHA `f0c144511e32c9b62cbace07472fd21108510d17`: `completed` / `success`. Job `test` completed successfully, including setup, container initialization, checkout, credential guard, `npm ci`, syntax checks, `npm test`, disposable PostgreSQL session integration, Compose stack smoke and its three health endpoints. This is still CI, not the live Coolify service.
- Main HEAD remains `f0c144511e32c9b62cbace07472fd21108510d17` at this recheck. PR #23 is open on branch `docs/verified-live-blockers-2026-12-10`; it is the existing documentation continuation, not a new deployment PR. Issue #7 remains open.

### Public endpoints and network path
- Retried read-only web GETs for `/health/live`, `/health/ready`, `/health/version`, and `/auth/well-known/jwks.json`: all four remain inaccessible to the web retrieval service, with no origin status or response body.
- Independently retried from the execution container: `getent ahostsv4 backend.takatak.ca` returned no address (exit 2); all four HTTPS `curl` requests returned exit 6, HTTP 000, `Could not resolve host`. This establishes the resolver limitation of this execution environment only. It does not establish a global DNS failure or prove the production origin is down.
- DNS-over-HTTPS checks through the web retrieval service also could not be fetched. No live SHA, health payload, TLS certificate observation or JWKS key ID was obtained in this pass. The 2026-12-07 operator receipt for SHA `26f4e85…` remains historical only.

### Expanded in-repository JWKS scan
- GitHub reported 95 repositories visible to the linked `takatakca` account. Organization-wide code searches for the exact backend JWKS URL and related issuer/client terms returned no other code consumer; the exact URL occurred only in this backend's deployment documentation.
- Two additional OAuth clients found while searching the organization, `BMBD.CA` and `pppmtl`, configure the canonical TAKATAK Supabase Auth issuer by default (`pcjfahhlozsseqqevimi.supabase.co/auth/v1`) and retrieve that issuer's `/.well-known/jwks.json`. They are not evidence of consuming this legacy backend's JWKS. Other non-code partner/runtime consumers still require owner confirmation; do not declare the consumer inventory complete.

### Access and action status
- Tool availability was rechecked: GitHub and Gmail actions are exposed; no Coolify, PostgreSQL or Google Drive connector/tool is present. Plugin search for Coolify returned no available plugin. Google Drive remains unavailable per the owner's prior `DISABLED_BY_ADMIN` report; no Drive read/write occurred.
- No production database connection/audit, Coolify log access, configuration read, deployment, environment change, migration/import, provider change, SMS or email send was performed. SMS/Twilio remains paused.
- A–G remains not closed: live session A untested; B archive mapping awaits original archive and owner confirmation; C reversible legacy AES-GCM credential remains for unlinked Upmind records; D dedicated SELECT-only audit connection is absent; E no genuine SMTP delivery receipt; F code scan expanded but non-code inventory remains owner-held; G archive destination/retention/restore policy remains undecided.
- No completion email sent. Do not send `TERMINÉ — TAKATAK Backend` until every required LIVE gate has independent evidence.


## Revalidation update — 2026-12-10 19:48 EST (GPT-6)

### PR-head CI and review state
- Re-fetched PR #23: still OPEN, unmerged, mergeable; branch `docs/verified-live-blockers-2026-12-10`, head `0073c5917966202ed35c6e301793c2530ad8a682`, base main `f0c144511e32c9b62cbace07472fd21108510d17`. It remains documentation-only; no merge or deployment performed.
- Exact PR-head Backend CI [48674194497](https://github.com/takatakca/takatakbackend/actions/runs/48674194497) now reports `completed` / `success`. Its `test` job completed successfully, including credential guard, `npm ci`, syntax checks, `npm test`, disposable PostgreSQL session integration and Compose/three-health-route smoke. This proves the PR branch's CI only; it does not establish a production deploy or live runtime SHA.
- PR discussion contains an automated Claude review notice: code review was skipped because the organization has no extra usage available. This is not an approval or substantive review. No human approval was evidenced in the fetched timeline. Keep PR open and do not merge on the basis of green CI alone.

### Current production blockers unchanged
- Re-read the current PR branch WORKLOG, AGENT_HANDOFF, audit, main PROJECT_STATUS and TASK_QUEUE, plus AGENTS.md. Issue [#7](https://github.com/takatakca/takatakbackend/issues/7) remains OPEN and still requires actual Coolify mapping/deployed SHA, PostgreSQL backup and archive/account/session reconciliation, read-only audits, signing-key/JWKS consumer confirmation and controlled real customer-session evidence.
- Public endpoint results have not been newly improved in this pass; the prior recorded probes remain non-responses from this environment, not proof of global DNS/origin failure. No current live SHA, health body, TLS observation or served JWKS key ID is available.
- A–G remain open as previously itemized: A live OTP/dashboard/refresh/logout; B owner mapping for legacy phone archive; C removal/disposition of reversible encrypted legacy password; D isolated SELECT-only PostgreSQL audit connection; E real SMTP/Nodemailer delivery receipt; F complete partner/non-code JWKS consumer inventory; G owner-selected archive, retention, access/encryption, backup and restore evidence.
- Tool discovery again shows no Google Drive, Coolify or PostgreSQL connector. The repository records Drive as DISABLED_BY_ADMIN; no Drive read/write was possible. No production action, email, SMS, purchase, secret read, migration, deployment or database mutation was performed. SMS/Twilio remains paused.
- Next: owner/admin supplies authorized Coolify/log and PostgreSQL SELECT-only access plus archive/test identity/SMTP receipt and decisions; obtain substantive PR review/owner disposition. Then perform live checks against the exact deployed SHA and update issue #7. Do not send the `TERMINÉ — TAKATAK Backend` email until every gate is independently verified.


## Follow-up correction — 2026-12-10 19:50 EST

The 19:48 entry above records the CI result for the then-current PR head `0073c5917966202ed35c6e301793c2530ad8a682`, which passed run [48674194497](https://github.com/takatakca/takatakbackend/actions/runs/48674194497). The three documentation updates made after that verification advanced PR #23 to `a5e7b2679e754a3abe12cf4de43908050d599e83`. GitHub now reports a new PR CI run [48684970628](https://github.com/takatakca/takatakbackend/actions/runs/48684970628) as **queued** for this newer head. Therefore the latest PR branch does **not yet** have a completed-success CI receipt; do not transfer the earlier green result to the new SHA. PR #23 remains open/unmerged, issue #7 remains open, and no production/live status changed.
