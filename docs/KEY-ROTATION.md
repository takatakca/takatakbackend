# Signing-key rotation plan (issue #2)

Status (2026-12-07): **not rotated.** `keys/private.pem` is still tracked on `main`; treat the key as compromised. Issue #2 shows state `closed` (reason `not_planned`, closed by `takatakca` on 2026-11-29) but nothing in the repository or the CI guard shows a rotation; closing the issue did not remove the risk. The owner decides whether to reopen it. No key material appears in this document or must ever appear in Git, logs, PRs or chat.

## How the backend uses the key (verified in source)

- Signing: `controller/authSession.js` signs RS256 access tokens with `loadPrivateKey()` (`JWT_PRIVATE_KEY`, else `PRIVATE_KEY_PATH`), header `kid` = `JWT_KEY_ID` (default `takatak-key`), lifetime `ACCESS_TTL` (default **1h**), issuer `ISSUER`.
- Verifying: `middleware/authMiddleware.js` verifies with `loadPublicKey()` — **one** public key only (`JWT_PUBLIC_KEY`, else `PUBLIC_KEY_PATH`, else the bundled `keys/public.pem` as last fallback). There is no multi-key (overlap) support: after the switch, access tokens signed by the old key stop verifying.
- Refresh tokens are opaque random values stored as SHA-256 in PostgreSQL; they do **not** depend on the signing key. After a cutover, clients lose at most one access token (≤ 1 h) and recover by refreshing.
- JWKS: `GET /auth/well-known/jwks.json` (`getJwks`, `controller/Auth.js`) is built from the configured public key and is not cached stale; external verifiers pick the new key by `kid`.
- Guards: `npm run check:release` fails production when the private/public key is missing or points at the bundled files; CI's `check-tracked-secrets` pins the legacy blob and keeps failing for any new PEM private-key header.

## Owner-held steps (an agent must not do 1–3)

1. **Inventory consumers** (issue #2, box 1): every service that verifies TAKATAK JWTs — old `takatak` frontend, the V1 app at takatak.ca/tktk.ca, Auth project, any integration using the JWKS or the bundled `public.pem`. Record which read the JWKS and which pinned the old public key.
2. **Generate a new RSA-2048+ pair outside Git** (on a trusted machine or the host's secret tooling). Never paste the private key anywhere but the host's secret store.
3. **Store** in Coolify secrets (names only): `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, new `JWT_KEY_ID` (for example `takatak-2026-12`; never reuse `takatak-key`). Plain PEM, `\n`-escaped or base64 are accepted by `utils/signingKeys.js`.
4. **Choose the cutover** (decision for the owner):
   - *Hard cutover (recommended):* deploy with the new pair; old access tokens fail verification and clients refresh within ≤ 1 h. No code change needed.
   - *Overlap:* requires a code change to accept two public keys by `kid` during `ACCESS_TTL`; only worth it if a consumer cannot refresh. Not implemented.
5. **Deploy** the exact reviewed `main` SHA with the new secrets; the existing readiness check must pass first (`npm run check:release` in the authorized runtime).
6. **Verify after rotation** (read-only, receipts into `docs/DEPLOYMENT.md`). The automatable checks are in `BASE_URL=https://<confirmed-host> EXPECTED_SHA=<main sha> EXPECTED_KID=<new kid> node scripts/verify-rotation.js` (GET only; prints PASS/FAIL, never a key); the rest stays manual. Checks: `/health/live`, `/health/ready`, `/version` SHA = `origin/main`; new sign-in returns a token whose header `kid` equals the new `JWT_KEY_ID`; JWKS lists only the new `kid`; an old token is rejected (401); refresh and logout still work; consumers from step 1 verify.
7. **Remove the old key from the tree**: one PR deleting `keys/private.pem` (and replacing or deleting `keys/public.pem` and its fallback in `utils/signingKeys.js`), updating the CI pin in `scripts/check-tracked-secrets.js` and the rotation line it prints. Do this only after step 6 is green. Git history still holds the old key: it stays compromised forever; history rewriting is optional and is a separate owner decision.
8. **Close out**: update `WORKLOG.md` and `docs/DEPLOYMENT.md` with the evidence; reopen issue #2 for tracking before step 1 and close it after step 7 if the owner wants the record to match reality.

## What an agent can do afterwards (once the owner confirms steps 3 and 5)

Run step 6 against the confirmed URL, and prepare the step 7 PR. Not before: removing the file earlier would break an unidentified live deployment that still falls back to the bundled public key.
