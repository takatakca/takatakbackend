# TAKATAK legacy backend

This Express 5 / PostgreSQL service is an **existing legacy API**, not a new TAKATAK identity authority. The GROUPE TAKATAK ecosystem must use its canonical identity, tenant-scoped permissions and entitlements. Do not build a separate master customer directory in this service.

## Project continuation

Agents and maintainers should read [AGENTS.md](AGENTS.md) and [WORKLOG.md](WORKLOG.md) first, then the five maintained documents: [project status](docs/PROJECT_STATUS.md), [task queue](docs/TASK_QUEUE.md), [agent handoff](docs/AGENT_HANDOFF.md), [deployment](docs/DEPLOYMENT.md) and [architecture decisions](docs/DECISIONS.md). These documents track current GitHub SHA, blockers and the evidence needed for an actual release.

## Current API

- `POST /auth/register`, `/auth/login`, `/auth/verify-otp`, `/auth/resend-code`: legacy endpoints retained by default. PR #1 retirement is reconciled behind exact startup opt-in `TAKATAK_LEGACY_AUTH_RETIRED=true`, returning HTTP 410 with `Cache-Control: no-store`. Do not activate before verified consumer migration; continued availability is not approval for new consumers.
- `POST /auth/verify-otp`: only the email-code path links or creates the billing (Upmind) account. The phone-code path signs in and keeps an existing link, but never creates one. A rejected or expired phone code returns 400; too many checks returns 429.
- `POST /auth/refresh`: rotates a valid refresh token independently of an expired access token. Accepts HttpOnly `sid` and `refresh_token` cookies or the same JSON fields for API clients. Persist the rotated cookies. The returned `accessToken` includes current profile claims and a unique JWT ID.
- `POST /auth/logout`: requires Bearer JWT; deletes only the verified token's session.
- `GET /auth/well-known/jwks.json`: exposes a public verification key (not a private signing key).
- Legacy phone inputs now normalize to E.164; ten-digit Canadian/US numbers default to `+1`. Existing wrongly prefixed records need audited migration.
- `GET /user/upmindClientId`: retains JWT/session/user checks; the same opt-in retires new Upmind session exchange with HTTP 410.
- `GET /user/dashboard`: legacy authenticated user dashboard. Billing collections are loaded through complete paginated Upmind lists; summary counts are `null` when an account is unlinked or Upmind data is incomplete/unavailable, never a fabricated zero. Inspect `sections.orders`, `sections.invoices` and `sections.tickets` individually when `integrationStatus` is `partial`.
- `GET /user/sessions`: authenticated user's active sessions, paginated with a default/max page size of 50 (`?limit=1..50&cursor=<opaque>`). Response retains `sessions` and adds `hasMore` / `nextCursor`; omit query parameters for the original first-page behavior. Rows include the current-device marker and never expose IP addresses or refresh-token hashes.
- `DELETE /user/sessions/:sessionId`: revoke one other active session owned by the authenticated user; use `/auth/logout` for the current session.
- `POST /user/sessions/revoke-others`: atomically revoke every other active session while preserving the current one.
- Both revocation routes require a session created within the previous 10 minutes; refresh does not extend this step-up window. Reauthenticate with the existing OTP flow when the API returns `REAUTHENTICATION_REQUIRED`.
- `GET /health/live`: process liveness (200 without database check).
- `GET /health/ready`: readiness (200 with the PostgreSQL schema available; otherwise 503).
- `GET /health/version`: exposes the revision built into the image (`revision` is a GitHub SHA or `null`; see [build provenance](docs/BUILD-PROVENANCE.md)); compare with actual hosting deployment history, not CI alone.
- Legacy email OTP verification enforces at most five attempts per code and atomically consumes a successful code. These legacy routes still await the central TAKATAK Auth cutover.

## Local setup

Use Node.js 20 or newer. Run `npm ci`, configure environment variables outside Git, then `npm run dev`. Run `npm test` for unit tests; CI runs these checks on pushes and pull requests.

For the **confirmed production runtime only**, run `npm run check:release` with `NODE_ENV=production`, the new signing key pair in `JWT_PRIVATE_KEY` and `JWT_PUBLIC_KEY`, new `JWT_KEY_ID`, PostgreSQL DATABASE_URL and exact HTTPS `CORS_ORIGINS`. The offline check rejects the repository's exposed signing key, mismatched RSA pairs and unsafe origins. It neither deploys nor verifies connectivity to production services.

Required runtime configuration depends on the enabled legacy integrations. In particular:

| Name | Purpose |
| --- | --- |
| `TAKATAK_LEGACY_AUTH_RETIRED` | Exact `true` enables retirement after migration; unset/false retains current routes. Read once at startup; activation requires restart and the deployment runbook. |
| `PORT` | HTTP port (default 3000) |
| `NODE_ENV` | Set to `production` for secure refresh cookies |
| `DATABASE_URL` | Private PostgreSQL connection URL on Coolify |
| `JWT_PRIVATE_KEY` | **Required.** The host injects the RS256 private key PEM from its secret store (plain, `\n`-escaped or base64). The backend never reads a private key file. |
| `JWT_PUBLIC_KEY` | Matching SPKI public key PEM (same formats) for verification and JWKS. Takes precedence over `PUBLIC_KEY_PATH` |
| `PUBLIC_KEY_PATH` | Optional external public key file when `JWT_PUBLIC_KEY` is absent. Release checks use the bundled public key only to reject the compromised pair. |
| `ISSUER` | JWT issuer (defaults to `https://takatak.ca`) |
| `JWT_KEY_ID` | Identifier attached to RS256 tokens and published in JWKS; coordinate with real key rotation |
| `ACCESS_TTL` | JWT TTL (defaults to 1 hour) |
| `REFRESH_TTL_DAYS` | Refresh session sliding TTL (defaults to 30 days) |
| `CORS_ORIGINS` | Comma-separated **exact** trusted browser origins |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SENDER_EMAIL` | OTP email via authenticated TLS SMTP only (465 implicit TLS; 587/2525 mandatory STARTTLS). No HTTP mail fallback. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` | Legacy phone OTP |
| `UPMIND_KEY`, `UPMIND_BRAND_ID`, `UPMIND_SECRET` | Existing Upmind integration |
| `PASSWORD_ENCRYPT_SECRET` | Legacy password encryption key |

Do not commit environment files, live keys or deployment credentials. CORS does not replace JWT validation or tenant authorization.

## PostgreSQL deployment and validation
The read-only `npm run audit:cutover` command reports **only aggregate** PostgreSQL schema/account/session/archive-import counts, and rejects empty or unimported targets. Its `productionApproved` value is always `false`, including when an import receipt is present: the LIVE operator must reconcile original customer archives, signing keys and real account sessions separately. No data import, mail, SMS or deployment is performed by this audit. See `docs/DEPLOYMENT.md`.


See [the deployment runbook](docs/DEPLOYMENT.md) for Coolify configuration, backup import, release evidence and rollback.

`npm test` runs unit and HTTP contract tests. `npm run test:postgres` creates a uniquely named disposable database on loopback PostgreSQL, initializes the schema, imports offline fixtures and verifies registration, OTP, JWKS, dashboard, refresh and logout. Set `TEST_PG_PORT`, `TEST_PG_USER` and `TEST_PG_PASSWORD` as needed. The integration uses a simulated email transport and does not contact billing providers.

PostgreSQL enforces normalized phone/email uniqueness and session ownership. Expired sessions are rejected immediately and reclaimed in bounded batches. `npm run audit:phones` and `npm run audit:sessions` return aggregate counts. Existing accounts can be imported from offline NDJSON with `npm run import:archive -- users.ndjson sessions.ndjson`.

The legacy signing key remains compromised. Configure a fresh matched key pair from the secret store before routing production traffic.
