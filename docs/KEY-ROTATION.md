# Signing-key rotation plan (issue #2)

> **Revalidation note — 2026-12-10 18:30 EST:** the 2026-12-07 operator-reported rotation/key ID remains recorded as historical evidence. The current public probe of `/auth/well-known/jwks.json` did not obtain an origin response, so the served key ID and consumer compatibility have not been independently re-proven in this continuation. The current `keys/` tree listing contains `public.pem` only; no key file was opened. Do not remove public-key fallback, change signing configuration or retire legacy auth without the full consumer inventory and a fresh live receipt. See `docs/ROTATION_LIVE_AUDIT_2026-12-10.md`.


Status (2026-12-07): **rotation deployed; key file removed from the tree by this PR.** The new RSA-2048 pair (kid `takatak-2026-12`) is live in the Coolify environment variables since 2026-12-07 and the JWKS serves only the new `kid`; `keys/private.pem` is deleted by this PR (owner approval 'oui à tous', 2026-12-07 17:02 EST). Git history still holds the old key: it stays compromised forever; history rewriting is a separate owner decision. Issue #2 shows state `closed` (reason `not_planned`, closed by `takatakca` on 2026-11-29) but nothing in the repository or the CI guard shows a rotation; closing the issue did not remove the risk. The owner decides whether to reopen it. No key material appears in this document or must ever appear in Git, logs, PRs or chat.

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

## Prepared change list for step 7 (do not apply before step 6 is green)

Exact edits for the later PR, found by searching the tree on main 957f971:

1. Delete `keys/private.pem`. Keep the `keys/private.pem` lines in `.gitignore` and `.dockerignore`.
2. `scripts/check-tracked-secrets.js` (lines 10–11, 21, 55): drop the legacy path/blob pin so any tracked private key fails, and stop printing the "issue #2 rotation not completed" warning. Update `test/trackedSecrets.test.js` (the "original immutable blob" test) to expect a failure for `keys/private.pem` with any content.
3. Keep `keys/public.pem` until the old public key is no longer needed as a **denylist**: `scripts/check-release-readiness.js` (lines 58–79) and `scripts/verify-rotation.js` compare against it to reject the exposed pair, and `test/signingKeys.test.js` (lines 69–70, 143) uses it. If the file is removed later, first replace those comparisons with a stored modulus fingerprint of the old public key (a public value, not a secret).
4. `utils/signingKeys.js` (lines 8, 34–36): remove the bundled-public-key fallback so a missing `JWT_PUBLIC_KEY` fails closed (production readiness already requires it); update `test/signingKeys.test.js` line 68–70 accordingly. Do this only after every consumer from step 1 verifies through the JWKS.
5. Docs: close the rotation items in `docs/DEPLOYMENT.md` (step 7), `docs/FINALIZATION.md` (B2/B3), `docs/TASK_QUEUE.md` (TK-BE-001/023), `docs/PROJECT_STATUS.md`, and record the evidence from step 6 in `docs/DEPLOYMENT.md`.
6. Git history still contains the old private key; rewriting history is a separate owner decision and does not make the key safe.

## Consumer inventory, in-repository part (2026-12-07, main 26f4e85)

Verified by search of this repository only. Names and paths, no key material.

| Consumer | How it gets verification material | Status |
| --- | --- | --- |
| Backend itself (`utils/signingKeys.js`) | `JWT_PUBLIC_KEY`, else `PUBLIC_KEY_PATH`, else bundled `keys/public.pem` (fallback still present) | Production uses the environment key (kid `takatak-2026-12`) per the operator record |
| `GET /auth/well-known/jwks.json` (`routes/handler.js`) | Serves exactly one RS256 key | Public endpoint; any external verifier must use it |
| `scripts/verify-rotation.js` | Reads `keys/public.pem` only as the denylist of the OLD key; GET-only checks of the host | Needs a reachable host |
| `scripts/check-release-readiness.js` | Compares paths against `keys/*.pem`; does not read the private file | OK after PR #20 |
| `.github/workflows/backend-ci.yml`, `integration/postgres-session.js` | Generate throwaway key pairs per run | No static key used |
| `compose.yaml` | Requires `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, `JWT_KEY_ID` | OK |

**Open (owner / other repositories):** any service outside this repository that verifies TAKATAK access tokens (frontend, Auth project, partner APIs) must be listed by the owner and confirmed to use the JWKS URL, not a copied public key. The bundled public-key fallback in `utils/signingKeys.js` stays until that list is confirmed. This agent can only see `takatakca/takatakbackend`.

**Test evidence (agent, 2026-12-07):** register, verify email, dashboard, refresh and sign-out pass against a throwaway loopback PostgreSQL 16 (`npm run test:postgres`, 1/1), plus 117/117 unit tests. This is not a test of the live host.

## Consumer inventory, other TAKATAK repositories (2026-12-08, read-only scan)

Scan of shallow clones (names and paths only, no key material): `takatakca/takatak` (9967043), `takatakca/takatak-v1` (53fef8c), `takatakca/TAKATAK-APP` (13c4cc3). Terms searched: jwks, well-known/jwks, backend.takatak.ca, jsonwebtoken, jwks-rsa, jose, BEGIN PUBLIC KEY.

| Repository | Finding | Uses backend JWKS or public key? |
|---|---|---|
| takatak (frontend) | `src/app/context/AppContext.js` calls `/auth/register`, `/auth/login`, `/auth/verify-otp`, `/auth/resend-code`, `/auth/logout`; uses `jwt-decode` (decode only, no signature check) on the Upmind token | No |
| takatak-v1 | JWKS code belongs to its own issuers (`/api/integrations/knowledgeai/jwks`, `/api/integrations/mimt/jwks`) and to Bluesky OAuth metadata | No |
| TAKATAK-APP | No JWT/JWKS match | No |

Conclusion from these three repositories: none verifies a backend token against `/auth/well-known/jwks.json` or a copy of `keys/public.pem`. Not scanned: Auth project (TK-BE-010), partner APIs, KnowledgeAI, LIVEID-TAKATAK, TAKATAK-Intelligence-OS. **Owner still to confirm** the full external list before the bundled public-key fallback is removed.
