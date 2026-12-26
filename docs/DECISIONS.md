## 2026-12-25 — Billing accounts follow a proven email address

A billing (Upmind) account is linked or created only at an email-code sign-in. A phone code proves the phone number only: it signs the user in and keeps an existing link. The two commented-out scripts (`get-token.js`, `utils/tokenKeepAlive.js`) are kept.

— signé : Claude Code (ÉCRAN 1, agent takatakbackend) · 2026-12-25 20:56 EST

## 2026-12-13 UTC — Session and dashboard contracts

One RS256 signer supplies the same profile fields at sign-in and renewal. Each issue gets its own JWT ID, even within the same second. Database checks remain authoritative. Private signing material comes only from `JWT_PRIVATE_KEY`. The checked-in public key serves only to reject the retired pair at preflight.

The dashboard adds per-section availability. In partial results, each confirmed collection retains its data and only unconfirmed totals are null. Missing and ambiguous Upmind identities stay unlinked. Preserve plus aliases, dots and explicit international dialing codes.

Signed by Codex, 2026-12-13 UTC.

---

# Architecture and release decisions — TAKATAK backend

## PostgreSQL production cutover — 2026-12-05

Matt selected self-hosted PostgreSQL on Coolify for this service. Use the current README and the PostgreSQL runbook below for operations. All earlier storage-provider instructions in this file describe superseded deployments.

The relational schema preserves account identifiers and session owners. Conditional SQL updates enforce OTP attempts/consumption, refresh rotation and Upmind leases. Coolify deployment and live revision require independent evidence.

— Codex pour Taktak.
_Last updated: 2026-12-01._

| ID | Decision | Why / consequence |
| --- | --- | --- |
| D-001 | Preserve existing `takatakbackend` Express + MongoDB code; no fresh rewrite. | Reuse functional legacy endpoints during migration. |
| D-002 | Canonical TAKATAK Auth remains sole cross-product identity owner. | This repository cannot invent a second master CRM or grant AHMV/other product entitlement automatically. |
| D-003 | Do not activate unconditional auth retirement before verified identity migration. PR #1 may be source-integrated only behind an explicit default-OFF startup gate. | Refined 2026-11-07 under the owner's sequential merge request: source integration preserves current login handlers; only exact `TAKATAK_LEGACY_AUTH_RETIRED=true` enables uncached 410. Host, consumer migration and key rotation remain activation gates. |
| D-004 | A JWT signature alone is not authorization while its old private key is public. | Require matching, unrevoked, unexpired MongoDB session and verified user; role comes from database. Still rotate key (#2). |
| D-005 | Access token expiry does not gate refresh. | Refresh requires valid session ID + opaque refresh token; rotate atomically; logout requires valid bearer access token. |
| D-006 | Use SHA-256 digests for new opaque refresh tokens, with bcrypt fallback for existing records. | Keep migration compatibility, prevent storing bearer refresh secrets in plaintext. |
| D-007 | Require exact browser origins and secret-based API-key comparison. | No wildcard credentialed CORS; Origin header can be spoofed and is not authentication. |
| D-008 | Maintain legacy Upmind membership only for the authenticated account. | Avoid cross-customer fuzzy record associations; future multi-tenant access needs explicit tenant permissions. |
| D-009 | CI is not deployment. | Do not claim live success without provider service/branch, release SHA, runtime logs and health checks. |
| D-010 | Move session TTL to explicit `expiresAt`, with deliberate index migration. | Existing 7-day index can expire 30-day sessions; schema update alone does not remove it. |
| D-011 | Follow `AGENTS.md` and five-file handoff on each session. | Enables resume without agent collisions or undocumented work. |
| D-012 | Normalize new legacy phone inputs in E.164; assume `+1` only for ten-digit NANP numbers. | Stop silently prefixing Canadian numbers with `+234`; historic records require validated migration. |
| D-013 | Configure consistent RS256 `JWT_KEY_ID` on issuer and JWKS. | Prepares rotation; does not replace external key provisioning. |
| D-014 | Use cryptographic OTPs and persisted 30-second legacy login cooldown. | Mitigates predictable-code and resend abuse until Auth cutover. |
| D-015 | Reject release configuration using known exposed signing keys or a mismatched RSA key pair. | Offline `npm run check:release` provides a fail-closed configuration gate; an actual provider deployment and online health still require verification. |
| D-016 | Audit production session TTL indexes in read-only mode before any manual migration. | `npm run audit:sessions` reports missing `expiresAt` TTL or obsolete `createdAt` TTL; changing indexes requires correct DB, backup and access authorization. |
| D-047 | Add self-service session inventory and revocation to the legacy API using the existing PostgreSQL sessions table; always scope by authenticated user and preserve the current session in revoke-others. | Closes a direct competitor gap without a new identity store, provider, migration or cross-product entitlement; the canonical TAKATAK Auth service remains master. |
| D-048 | Require a server-side session created within the last 10 minutes before sensitive session revocation; refresh does not extend the window. | Mirrors competitor step-up protection without adding a new factor/provider; older sessions must reauthenticate through existing OTP sign-in. |

| D-017 | Verify refresh secret and sign the access JWT before the atomic database token rotation. | A guessed session ID must not reveal user state, and misconfigured keys must not invalidate otherwise valid refresh tokens. |
| D-018 | Cap legacy email OTP checks at five attempts using atomic MongoDB updates; consume successful code once. | Prevent brute force/concurrent code reuse pending replacement by canonical TAKATAK Auth. |
| D-019 | Report deployment revision only from validated 40-hex runtime SHA metadata. | `/health/version` must return null rather than falsely claiming a release; compare against provider deployment record. |

| D-020 | Load the current JWT public key for each JWKS request and cap its HTTP cache to 60 seconds. | Avoid indefinitely publishing a stale key after authorized secret rotation while allowing downstream verifiers a bounded cache. |
| D-021 | Expired legacy email OTP cleanup must match the old code hash and expiry in an atomic update. | A stale expired-code request must never overwrite a newly issued verification code. |

| D-022 | Legacy phone OTP must load select:false Upmind client ID before attempting account association. | Prevent duplicate customer provisioning when a previously linked account signs in by phone. |
| D-023 | Clear temporary reversible Upmind password once account association is established; validate AES-GCM secret and serialized format on use. | Minimize unnecessary retained credentials without breaking existing ciphertext records; eliminate remaining reversible password storage through central Auth migration. |

| D-024 | Do not provision Upmind customers from an incomplete paginated search. | Follow all bounded `limit`/`offset` pages, require consistent integer `total`, and mark uncertain results for review; avoid duplicate or wrong-tenant links. |
| D-025 | Require valid provider client IDs on both existing and newly created Upmind associations. | Never persist null, malformed or arbitrary-object identifiers as a customer's billing account. |

| D-026 | Test the actual Upmind association service with isolated mocked HTTP responses, not just pure matching helpers. | Prove missing/partial results cannot trigger a POST, valid later-page links are reused, and complete empty results allow one controlled provisioning attempt. |
| D-027 | Protect the authenticated legacy Upmind client-token exchange from caching and weak/missing signing configuration. | Issue no-store five-minute owner-bound tokens, return controlled errors for unlinked users or insufficient server secret, and verify consuming integration before production cutover. |

| D-028 | Run targeted tracked-secret detection before dependency installation in CI. | Reject new private PEM, tracked environment files, key containers and recognizable tokens; do not mistake a passing guard for credential rotation. |
| D-029 | Pin the already-exposed `keys/private.pem` to its immutable original Git blob while live consumers migrate. | Avoid accidentally accepting a new leaked signing key or breaking a currently unidentified deployment; actual old key remains compromised until coordinated rotation and repo cleanup. |

| D-030 | Paginate owner-scoped Upmind billing lists and reject incomplete/malformed `data` or `total` before calculating counts. | A first page or an incomplete HTTP 200 response must not masquerade as a fully verified list of orders, invoices or tickets; defer counts on provider errors. |
| D-031 | Return unknown (`null`) dashboard billing metrics for unlinked Upmind accounts as well as unavailable integrations. | Missing linkage is not proof that a customer owes zero invoices or has zero orders; only completed Upmind responses support numeric totals. |

| D-032 | Use a two-minute per-user MongoDB compare-and-set lease before legacy Upmind client creation; persist the returned ID only for the still-active lease owner. | Prevent simultaneous backend workers creating duplicate remote customers and overwriting linkage; interrupted locks expire, but provider uniqueness/idempotency and cross-system races still need verification. |

| D-033 | Obtain the MongoDB provisioning lease before the entire Upmind client search rather than only before the create POST. | A second worker must not use an older empty search after the winning worker linked or created a client. |
| D-034 | Persist a lease-scoped `upmindProvisionAttemptedAt` marker *before* external creation and do not automatically retry an uncertain remote write. | Provider timeouts or process crashes can leave a created-but-unlinked Upmind client. Retry may search and reconcile exact identity, but must not send a second potentially duplicate POST without manual/provider evidence. |
| D-035 | Guard Upmind retry-state writes with the active lease rather than saving a stale Mongoose user document. | Never overwrite linkage assigned by another worker during a race or after expiry. |

| D-036 | Share an atomic MongoDB `lastOtpRequestedAt` compare-and-set reservation between legacy login and resend across phone/email channels. | Separate read/check/user.save operations let concurrent calls send multiple OTPs; a single DB operation limits one request per 30 seconds per account. |
| D-037 | Persist the email OTP hash, expiry and attempt reset before handing the code to SendGrid; persist registration before mailing its first code. | A delivery must not precede a durable verifiable code or account. Provider errors keep the 30-second cooldown; a saved but undelivered registration must recover through resend, not duplicate registration. |

| D-038 | Resolve SMS OTP account lookup by requesting at most two exact normalized phone matches and reject multiple matches (HTTP 409). | Twilio proves control of a phone, not ownership of any particular account when a phone is shared; arbitrary `findOne` can grant the wrong legacy identity. |
| D-039 | Add a read-only aggregate collision/index audit before enforcing a unique phone index in legacy MongoDB. | Existing phone records might have duplicates or erroneous historic country codes; a premature index creation could fail or disrupt production, so require ownership review, backup and approved migration first. |

| D-040 | Canonicalize historical phone values within the MongoDB read-only aggregate before counting duplicates; reject readiness on any invalid/missing phone. | Raw-string uniqueness can mask the same user's 10-digit and E.164 forms. The aggregation must not export PII; MongoDB 4.4+ compatibility and real data audit remain external gates. |

| D-041 | Prefer `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` PEM values from the host secret store over key files; keep `*_KEY_PATH` and the bundled public key as fallbacks. | Hosts can rotate without files on disk or in Git; the fallbacks keep an unidentified live deployment working until the owner switches. `keys/private.pem` is removed only after the new key is live (runbook). |
| D-042 | Mount `cookie-parser`; keep the header fallback in `requestCredentials`. | Standard `req.cookies` for refresh/logout; handlers mounted without the middleware (tests, other apps) still read cookies. |

| D-043 | Validate PostgreSQL session expiry indexes by PostgreSQL catalog metadata (actual indexed `expiresAt` column, ready/valid, plain single-key btree) instead of relying on an expected index name. | A wrongly recreated index on `createdAt` could falsely pass a name-only audit, while a properly renamed `expiresAt` index is valid; the source audit must remain read-only and live execution requires authorized Coolify DB access. |
| D-044 | Run CI syntax checks on all new PostgreSQL support files before costly isolated database and Docker smoke steps. | Fail fast for malformed source while keeping the PostgreSQL and full Coolify Compose checks mandatory before release. |

## Open decisions requiring live evidence| D-045 | Add a read-only PostgreSQL cutover evidence command that intentionally cannot approve production: aggregate counts plus transactionally recorded archive receipt are minimum indicators, never proof of full historical-account reconciliation. | Avoid exposing a fresh empty identity directory or treating a receipt as a substitute for source-archive/owner verification; no live writes or outgoing provider requests from the audit. |
| D-046 | Enforce LIVE-only external operations: no purchase, provider mutation or externally sent communication without item-specific authorization. | GitHub CI and isolated tests do not constitute a LIVE deployment, and missing Coolify/backup/rotation evidence remains a real blocker. |


- Which backend host/service/environment should deploy `main`?
- Which authenticated product consumes each legacy route, and when can login be retired?
- Which JWT consumers verify the exposed key, and which migration downtime window is acceptable?
- Which official TAKATAK Auth API and tenant/entitlement contracts should this service trust?

## 2026-11-07 decision evidence

The legacy frontend still references the old Render API; no current backend runtime SHA was verified. Actual Express HTTP tests preserve original handlers for unset/non-exact flags and require JWT/session authorization before the Upmind retirement response. No provider or data migration is implied.

Signature: Codex — ChatGPT Work.

## 2026-12-11 TK-BE-007 decision (Taktak, recorded by Claude Code)

Taktak adopts the recommendations in `docs/TK-BE-007-OPTIONS.md` as the working decision, to be applied in code only after the real-archive and real-database numbers exist:
- **0→+234:** per-record only, when the archive shows a Nigerian marker and the simulation (`npm run check:archive`, `nigerianRuleSimulation`) reports zero phone collisions; otherwise the row stays unverified and the user re-enters the number. Never a blanket rule. The normalizer keeps rejecting bare 0-prefixed numbers until then.
- **Reversible passwords:** stop storing new `encryptedPassword` values and stop depending on them for Upmind provisioning (random initial password plus reset), then purge the column after a verified backup. Not purged before Upmind provisioning without the stored password is confirmed to work.
- **Still owner/coordinator inputs:** real NDJSON archive, read-only `DATABASE_URL`, Upmind flow confirmation. No reset of any account without Matt's explicit yes for that exact account.
