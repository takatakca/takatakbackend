# Finalisation list — TAKATAK backend

Single list of what remains before the backend can be called finished. Details stay in `docs/TASK_QUEUE.md`; evidence in `WORKLOG.md`. Green CI means the code checks passed, **not** that production is deployed.

_Verified against `main` 9f5db43 on 2026-12-06: `npm test` 108/108 (Node 22); `npm run test:postgres` 1/1 on a disposable local PostgreSQL 16; `node scripts/check-tracked-secrets.js` passes._

## A. Done in source and verified

| Item | Evidence |
| --- | --- |
| Refresh token hash: stored SHA-256 = verified SHA-256; legacy bcrypt hashes accepted once then rewritten | `test/session.test.js`, `test/authFixesRegression.test.js`, PostgreSQL integration (rotation, replay, logout) |
| Signing key from `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY`; failure never echoes key material | `test/signingKeys.test.js`, `test/authFixesRegression.test.js` |
| Phones stored as +1 E.164; exact (case-insensitive, brand-scoped) Upmind email match | `test/phoneUtils.test.js`, `test/upmind*.test.js`, archive import normalisation in the PostgreSQL integration |
| Isolated customer-session test on PostgreSQL (TK-BE-009 source scope) | `npm run test:postgres`, run in CI with a `postgres:16` service |

## B. Needs the owner (no code can close these)

1. **TK-BE-002 / TK-BE-008** — confirm the Coolify service, URL and branch; record the live SHA. Then capture `/health/live`, `/health/ready`, `/health/version` and a real customer OTP → dashboard → refresh → logout receipt. (The agent session's network cannot reach the host, so nothing is verified live.)
2. **TK-BE-001 / TK-BE-023** — generate a new RSA pair outside Git, set it as `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` with a new `JWT_KEY_ID` on the host, redeploy, tell JWT consumers to re-fetch JWKS (steps in `docs/DEPLOYMENT.md`).
3. **After 2** — one PR removing `keys/private.pem` from the tree. The old key stays compromised; never trust it again. Do not remove it earlier.
4. **TK-BE-003** — activate `TAKATAK_LEGACY_AUTH_RETIRED=true` only after consumers are migrated and the owner approves.
5. **Issue #7** — authorised PostgreSQL backup, original archives, and reconciliation of account/session ownership before routing traffic; then run `audit:cutover`, `audit:sessions`, `audit:phones` read-only on the authorised target.
6. **Providers** — real Upmind tenant (TK-BE-006/017/019), Twilio, SendGrid/SMTP contracts verified with consented test users.

Binding rule (AGENT_HANDOFF 2026-12-05): no purchase, outbound message, provider mutation or live data change without an explicit yes for that item.

## C. Open engineering items

| Item | Note |
| --- | --- |
| TK-BE-010 | Canonical TAKATAK Auth, entitlements, tenant scoping — depends on the Auth project |
| TK-BE-007 | Legacy reversible password storage (`encryptedPassword`) and historic +234 data need a coordinated migration |
| TK-BE-020/021/022 | Rows still describe MongoDB; the logic is covered on PostgreSQL but the wording is superseded and should be refreshed |
| Competitor gaps | Passkeys, adaptive MFA, SAML/OIDC/SCIM, audit logs: `docs/COMPETITIVE-REVIEW.md` |

## D. Order of work

1. B1 → B2 → B3 (owner), then re-verify with the receipts in B1.
2. B5 and B6 before any customer traffic.
3. C items by priority after the release gates are green.
