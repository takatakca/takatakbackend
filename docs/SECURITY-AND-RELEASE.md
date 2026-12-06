# TAKATAK backend — security and release runbook

## Current release gate — PostgreSQL/Coolify, December 2026

PR #8 migrated the repository from MongoDB to PostgreSQL. Historical MongoDB index procedures below are **superseded** for this release. The current read-only `npm run audit:sessions` checks PostgreSQL catalog metadata and requires a valid ready plain one-column btree index on `takatak_backend.sessions."expiresAt"`; it cannot certify readiness based only on the old expected index name. Wrong-column replacement and renaming scenarios are covered in an isolated PostgreSQL regression test.

Production release still requires verification of the dedicated Coolify service, a backed-up and reconciled archive of original account/session identities, new RS256 signing keys with all JWT consumers migrated, `npm run check:release`, both read-only audits, provider-backed OTP/Upmind tests and public SHA/health evidence. Do not activate default-OFF legacy-auth retirement or write to a live database merely because GitHub CI is green.


## PostgreSQL production cutover — 2026-12-05

Matt selected self-hosted PostgreSQL on Coolify for this service. Use the current README and the PostgreSQL runbook below for operations. All earlier storage-provider instructions in this file describe superseded deployments.

Use `docs/DEPLOYMENT.md` for current database operations. Signing-key rotation still requires coordination with the token consumers.

## High-priority exposure: checked-in RSA signing key

## Owner-scoped session management (2026-12-06)

The API exposes `GET /user/sessions`, `DELETE /user/sessions/:sessionId` and `POST /user/sessions/revoke-others`. Every route requires the existing verified Bearer JWT middleware. SQL reads and updates are parameterized and constrained by the authenticated `userId`; single-session revocation also requires an active, unexpired row. The current session cannot be revoked through the device-list endpoint; use the existing logout endpoint. Revoke-others is a single atomic UPDATE excluding the caller's current session. The listing omits IP addresses and refresh-token hashes and returns private/no-store responses. Revoked sessions fail the existing database-backed authorization check on subsequent requests. Sensitive revocation also requires the current session's immutable PostgreSQL `createdAt` to be within 10 minutes; refresh does not renew this window. An expired window returns 403 `REAUTHENTICATION_REQUIRED` so the client must reauthenticate using the existing OTP flow.

This feature is additive and requires no schema migration or provider. It does not resolve the compromised signing-key issue below, the historical customer-data import or the unverified LIVE host.


The public repository contains `keys/private.pem` in tracked history. Assume the private key is compromised. The corresponding public key in `keys/public.pem` and the `takatak-key` JWKS identifier must not be treated as secure proof of token origin until rotation is completed.

**Coordinated action (requires deployment owner and connected consumers):**

1. Inventory services that sign or verify RS256 tokens and all currently accepted `iss`, `kid` and JWKS URLs.
2. Generate a **new** RSA signing key outside the repository and store it as a secret on the intended runtime; publish only its matching public key/JWKS. Set `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY` (host secrets; preferred over the `*_KEY_PATH` file variables) and a new `JWT_KEY_ID` consistently; verify resulting JWT `kid` equals the JWKS `kid`.
3. Support a controlled verification overlap only if absolutely necessary, with clear expiry; migrate clients and stop signing with the exposed key.
4. Rotate/cancel old sessions or force reauthentication according to a planned migration; replace any other credentials that may have leaked. Remove the private key from the current tree *after* the external secret is deployed, then handle repository history exposure with GitHub support/approved rewrite procedures.
5. Audit authentication logs and verification consumers. Record the completed rotation in WORKLOG.md.

**Do not delete or replace the existing key in a live legacy service without coordinated cutover**: that would break signing and token validation, and does not undo earlier exposure. The repository does not store the replacement secret.

## Tracked-secret prevention guard

GitHub Actions runs `node scripts/check-tracked-secrets.js` before installing dependencies. The script scans Git-tracked files for accidental credential artifacts and rejects changed/new private keys, confidential environment files and recognizable access tokens without logging their actual contents. The previously committed `keys/private.pem` remains in the repository history and is **still compromised**; it is temporarily recognized by one pinned Git blob SHA solely to avoid disguising it as a new secret or silently replacing it. This warning is not an exemption for rotation, and the old key must be retired through issue #2. Enable or review GitHub repository secret scanning as a complementary control, where available.

## Legacy OTP atomic issuance and provider failure handling

Both SMS and email legacy OTP endpoints reserve a shared 30-second cooldown with an atomic MongoDB predicate, preventing simultaneous login and resend from bypassing throttling. Email codes are generated via CSPRNG, hashed with bcrypt and persisted with expiry and zero attempts before SendGrid is invoked. Registration persists the account and code first. A provider error does not roll back the cooldown, so repeated immediate attempts are rejected; retry after 30 seconds. Registration returns HTTP 503 if delivery fails after the account has been saved; clients must use resend rather than register again. Legacy flow should eventually be retired through the owner-approved central TAKATAK Auth migration (PR #1).

## MongoDB TTL migration

The original Session model created a TTL index on `createdAt` expiring after 7 days, even though refresh session TTL defaults to 30 days. The new model sets the TTL on `expiresAt` (the actual session expiry). Mongoose will not automatically delete the old MongoDB index.

First, on a securely configured, authorized runtime, run the **read-only** `npm run audit:sessions` (requires `MONGO_URI`). Its exit code signals healthy/needs migration/error without making DB changes.

On the **correct database** after reviewing backups and the deployment:

```javascript
db.sessions.getIndexes()
```

Confirm that the new `expiresAt_1` TTL index exists with `expireAfterSeconds: 0`. If MongoDB has not created it and you have change permission, create it explicitly:

```javascript
db.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
```

After confirming the database and that the legacy `createdAt_1` index is the obsolete TTL index, remove **only that index**:

```javascript
db.sessions.dropIndex("createdAt_1")
```

Do not apply these commands blindly to other databases. Session refresh checks expiry in application code even before TTL cleanup.

## Deployment prerequisites

- Verify production identity authority and transition plan for PR #1 (retiring register/login/OTP). Do not merge it just to fix a CI conflict without confirming migration.
- Ensure `MONGO_URI`, `PRIVATE_KEY_PATH`, `PUBLIC_KEY_PATH` (if external), `ISSUER`, and required Upmind/Twilio/SendGrid settings are configured in the selected hosting environment.
- Configure `CORS_ORIGINS` to the exact trusted TAKATAK frontend origins. Never use wildcard origins together with credentials.
- Confirm /health/live returns 200 and /health/ready returns 200 with the **intended** database, and repeat after redeployment.
- Inspect the latest GitHub Actions `Backend CI` result and deployment runtime logs. CI passing alone does not establish production health.
- Confirm no routes allow a merchant to read another merchant's customer records. Legacy authenticated routes are not a multi-tenant authorization design.
- Enable GitHub-to-production deployment only after identifying the correct service/workspace and confirming runtime settings. The CI workflow does not trigger an external deploy.

## Legacy Upmind credentials and hidden model fields

Legacy `upmindClientId` and `encryptedPassword` are both `select:false` fields. Phone OTP verification must request both fields; successful email OTP consumption must request both as well. Otherwise `ensureUpmindClient` can fail to recognize an already linked user and attempt duplicate customer provisioning.

When an Upmind association is already established, `ensureUpmindClient` now clears any loaded temporary encrypted password before returning; exact search matches clear it as well. Existing stored AES-GCM records preserve the original `iv:tag:ciphertext` representation, while missing/invalid `PASSWORD_ENCRYPT_SECRET` produces a controlled error at use. **Not yet complete:** unlinked customers may retain reversible temporary passwords for legacy Upmind account creation. Elimination of that workflow requires an approved identity/payment integration migration and verified provider contract. Do not bulk-rewrite or delete customer passwords without a migration plan.

## Upmind paginated lookup safety

Official Upmind SDK guidance describes `limit`/`offset` pagination for list calls. The legacy integration now refuses to interpret an invalid, uncounted or partial list response as proof that an email has no existing client. It requires `data` and consistent numeric `total`, paginates up to 100 candidates, accepts only one exact email+brand+valid-ID match, and flags uncertain responses for review. Provider-specific live validation is still necessary, especially if `total` is global rather than search-filtered, or if many records are returned. An empty **complete** search is not a guarantee against simultaneous provision attempts by other processes.

Source: https://github.com/upmind/sdk-php#pagination

## Concurrency guard for Upmind client provisioning

Before any remote client-create POST, the legacy backend atomically claims a two-minute per-user MongoDB lease. A second local worker denied the lease does not provision. Persisting the new client ID requires the current unexpired lease token and an account still unlinked; the lease releases after the attempt, or expires after failure. The lock token and temporary password must not appear in logs or client responses. This is **not** a global guarantee against externally provisioned duplicate Upmind customers; verify the real provider's email+brand uniqueness/idempotency, search consistency and authenticated customer contract before activation.

## Upmind uncertain-create reconciliation

Remote Upmind creation is inherently non-transactional with MongoDB. The local lease now covers the entire client search and prevents acting on stale empty results. Immediately before sending a create POST, a lease-guarded `upmindProvisionAttemptedAt` is set in MongoDB. If the process crashes, the POST times out, or persistence fails, the marker remains. Do not automatically send a second POST for that account even after the lease expires; only an exact unique email+brand client found on a fresh search can be linked automatically. Otherwise an authorized operator must investigate Upmind records, verify the correct customer and brand, and explicitly resolve or reset the marker after establishing the remote outcome. This gate does not protect against other systems using independent accounts or old writes predating deployment.

## Upmind client exchange privacy

The authenticated `GET /user/upmindClientId` route issues a short-lived client association token only when the request's verified JWT session has a linked Upmind record. Its response is `private, no-store`; missing or weak `UPMIND_SECRET` is treated as unavailable instead of signing with an invalid key. The shared secret should be at least 32 high-entropy characters and never appear in Git or logs. Token semantics remain part of the legacy Upmind integration and require confirmation against the actual consumer.

## Duplicate legacy phone identity protection

`Users.phone` is not guaranteed unique in the current schema. Phone SMS login/resend/verification now use a bounded two-record lookup after E.164 normalization, and fail closed with HTTP 409 when the number matches multiple users; they never select the first arbitrary account for Twilio verification. `npm run audit:phones` performs only a read-only MongoDB aggregate collision count plus index inspection, emitting no numbers or customer records. During release preparation, run this only against the explicitly confirmed and authorized legacy database. A full unique `phone` index must **not** be enabled until real duplicate ownership has been investigated, backups verified and the legacy/canonical Auth migration coordinated. Without the index, simultaneous registrations may still create duplicates, so this is a mitigation rather than proof of global uniqueness.

## Legacy phone audit: canonical collisions and invalid values (2026-10-29)

The collision audit now checks equivalent phone spellings under conservative MongoDB 4.4+ expressions (`$replaceAll`, `$regexMatch`) rather than grouping raw phone strings. It counts unsupported, malformed, non-string and missing phone values separately as `invalidPhoneAccounts`, always failing readiness if any exist. The output does not contain personal numbers or emails. A full unique raw `phone` index does not alone prove normalized identity safety without a clean canonical collision report. Before a migration, verify the actual MongoDB version, gather authorized backup/ownership evidence, review collisions and historical +234 records individually, and do not let the application automatically modify indexes.

## Known legacy debt

- Existing register/login/OTP routes remain until PR #1 is intentionally merged.
- The current public RSA signing key and signing secret require a coordinated change.
- The shared cross-product identity, tenant entitlements and canonical TAKATAK customer resolution are **not implemented by the legacy MongoDB service**; they belong to platform services.
- Upmind now requires a single exact email **and configured brand ID** match before auto-linking a customer; cross-product tenancy and live Upmind response schema still need provider-backed verification. API failures must not be treated as confirmed zero orders.
- The legacy phone normalizer now uses E.164 and Canadian/US `+1` for ten-digit inputs. Historic MongoDB records may still carry incorrectly prefixed `+234`; migrate only after verifying true owners, never via blanket updates.
