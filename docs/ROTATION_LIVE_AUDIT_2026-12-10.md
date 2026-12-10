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
