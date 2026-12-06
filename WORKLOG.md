# Work log

- 2026-12-06 | Claude Code | claude/peaceful-allen-xelver (read-only review of PR #12, opened by takatakca) | done | Reviewed PR #12 (SMTP-only OTP): TLS enforced (STARTTLS required on 587/2525, implicit on 465, port 25 refused, TLS>=1.2, certificate validation on), no HTTP fallback, errors sanitised, transport closed; 110/110 tests and tracked-secret guard pass on c2f0d4e. Nits: unused `@sendgrid/mail` still in package.json/lock; test/startup.test.js and test/authFixesRegression.test.js still reference SENDGRID_API_KEY. No push to taktak/smtp-otp | owner decides merge of PR #12; follow-up: drop @sendgrid/mail
- 2026-12-06 | Claude Code | claude/peaceful-allen-xelver → PR pending | PR pending (112/112 local) | Verified the three auth fixes on main bc837e2; added read-only `npm run check:archive` (aggregate-only archive preflight for TK-BE-007) with tests and CI syntax check; FINALIZATION.md: owner checklist for TK-BE-002 and decision options for TK-BE-007/010; live health still unverifiable (proxy 403) | next: owner runs check:archive on the real archive and confirms the Coolify host; PR #11 still open

- 2026-12-06 | Claude Code | claude/peaceful-allen-xelver → PR #10 | done (merged bc837e2; main CI success; 108/108 local) | After PR #9 merge: main 2823ceb re-verified (108/108); TASK_QUEUE rows TK-BE-009/020/021/022 and FINALIZATION.md updated to the PostgreSQL reality; TK-BE-007 and TK-BE-010 documented as owner/Auth-project decisions; live health unverifiable (proxy 403, TK-BE-002); provisional remote branch claude/finalisation-list-1206 could not be deleted (proxy refuses ref deletion) | next: owner deletes that branch; owner items in docs/FINALIZATION.md section B

- 2026-12-06 | Claude Code | claude/peaceful-allen-xelver → PR #9 | done (merged 2823ceb) | Re-verified the three auth fixes (PR #5) against main 9f5db43 (108/108; PostgreSQL integration 1/1 on disposable PG16); added docs/FINALIZATION.md; TK-BE-009 source scope found already done | next: merge after CI; owner items in docs/FINALIZATION.md section B

- 2026-12-06 | Taktak | main | done (source + exact-SHA CI verified; LIVE deployment blocked by owner-controlled prerequisites) | Completed Clerk-parity owner-scoped session inventory and revocation APIs, 10-minute reauthentication guard, competitor review and docs; main SHA 2844d43936403505a5c6b867a1dbf305e6b02fb7 CI 47671394328 completed/success | confirm Coolify LIVE resource, authorized archive/backup, coordinated RSA rotation and canonical Auth consumers; SMTP-only transport and real health/session evidence before release; no unapproved external sends or production writes

- 2026-12-05 | ChatGPT | main | done (exact final CI and LIVE archive reconciliation pending) | New read-only npm run audit:cutover checks schema/aggregate accounts, sessions and archive receipts; never claims productionApproved; unit and isolated PG rollback/import tests, syntax CI; documentation updated | verify final exact-SHA CI, authorized LIVE Coolify resource/backup/import, JWT signing rotation and real customer session; no purchases, external sends or production writes without item-specific approval

- 2026-12-05 | ChatGPT | main | done (final exact-SHA CI/production proof pending) | Hardened PostgreSQL expiry-index catalog audit (actual ready valid single-key expiresAt btree), tested wrong-column spoof and renamed correct index in disposable PG; moved syntax checks before expensive CI; retitled production issue #7 for Coolify/PG, updated five docs | verify final head+CI, update Google Drive handoff; confirm backed-up Coolify PostgreSQL import, rotated JWT keys and live API/session receipts before declaring production

- 2026-12-05 | Codex | codex/postgres-cutover → PR #8 | source submitted | PostgreSQL-only data layer, import, CI and Coolify image | verify exact CI SHA and restore existing customer data before routing traffic on Coolify

- 2026-12-05 | Codex | codex/mongo-session-receipt | code submitted | TK-BE-009 isolated MongoDB customer session via HTTP and empty verify-OTP input fix | verify exact SHA CI, identify production target and confirm key rotation

- 2026-12-05 | Claude Code | claude/peaceful-allen-xelver → PR #5 | PR #5 (105/105 local; CI on PR) | Regression tests pinning the three auth fixes already on main: refresh hash stored = hash verified (SHA-256, legacy bcrypt rotates out), signing key from env never echoed, +1 phone storage and exact Upmind email match | next: merge after CI; owner key rotation and keys/private.pem removal stay open (TK-BE-001/023)

- 2026-12-02 | Claude Code | claude/eloquent-hopper-c68ra1 → PR #4 | done | Stored TAKATAK skills lot 1 raw under docs/taktak-skills/ (coordination_taktak, github_taktak in full; four others listed by title, text not yet received) | next: add the four missing skill texts when Taktak sends them

- 2026-12-01 | Claude Code | claude/eloquent-hopper-c68ra1 → PR #4 | PR #4 (99/99 local; CI on PR) | JWT signing keys load from JWT_PRIVATE_KEY/JWT_PUBLIC_KEY env vars (file paths kept as fallback), cookie-parser mounted, release preflight accepts inline keys; refresh/+1 phone/exact Upmind email re-verified as already on main | next: merge after CI; owner confirms host, sets new key pair per DEPLOYMENT.md 2026-12-01, then remove keys/private.pem (#2)

- 2026-11-07 | Codex — ChatGPT Work | codex/legacy-auth-gate-20261107 → PR #1 reconciliation | source complete; integration PR/CI pending | Reconcile PR #1 ancestry behind exact default-OFF startup gate; 95/95 Node22 tests passed, including 8 HTTP regression cases; no runtime/keys/DB/provider mutation | next: verify exact candidate/main CI and publish signed release receipt; keep activation blocked until host/consumer migration and issue #2 are verified

Newest first, one line per piece of work. Rule: `AGENTS.md` › Work log rule.
Format: `YYYY-MM-DD | agent | branch → PR | status | what | next step`

- 2026-10-29 | ChatGPT | main | done (live MongoDB and production authorization outstanding) | Canonical MongoDB-only phone audit now detects E.164-equivalent collisions and invalid phones without exposing values; tests CI 40946001438 successful; synchronized README + five docs and created dedicated Google Drive handoff | verify final exact-SHA CI, live MongoDB 4.4+ read-only audit, coordinate JWT rotation issue #2, Auth PR #1 and confirmed backend host

- 2026-10-16 | ChatGPT | main | done (live data audit and index migration blocked) | SMS login/resend/verification reject duplicate-number accounts (409) before Twilio; privacy-preserving read-only audit:phones detects collisions and full unique index, new tests and CI run 38942642798 success | verify final main SHA CI; run audit on confirmed authorized MongoDB, review phone ownership/backup before unique index; verify host and RSA rotation #2/central Auth PR #1

- 2026-10-16 | ChatGPT | main | done (live provider verification pending) | Shared MongoDB-atomic 30-second phone/email OTP cooldown; committed bcrypt email code before SendGrid; saved registration before delivery; 409 duplicates and 503 delivery recovery; new concurrency/provider tests; CI 38883037421 passed | verify final exact-SHA CI, actual SendGrid/Twilio and MongoDB test integration, production host and key rotation #2/central Auth PR #1

- 2026-10-16 | ChatGPT | main | done (production/provider verification gated) | Moved Upmind lease before search; marked remote creates durably before POST; prevented stale full-document retry saves; added crash/timeout/late-worker/reconciliation tests; CI 38852790065 passed | confirm exact final handoff SHA CI; verify real Upmind sandbox idempotency and hosting; coordinate RSA issue #2, Auth PR #1 and MongoDB TTL audit

- 2026-10-15 | ChatGPT | main | done (live Upmind/DB validation pending) | Added two-minute per-user MongoDB CAS lease, guarded Upmind client association persistence, losing-worker no-POST regression and tests; deployment notes updated | verify latest exact-SHA CI and diagnose failures; test real provider tenant, key rotation #2 and confirmed backend host

- 2026-10-15 | ChatGPT | main | done (live Upmind verification pending) | Fetch complete Upmind billing collections and report null dashboard totals on unlinked/invalid provider data; new mocked HTTP and owner dashboard regression tests passed CI 38774066176 | validate real provider schema and deployment after host selection

- 2026-10-15 | ChatGPT | main | done (known RSA exposure still requires rotation) | Added CI tracked-secret prevention, immutable SHA check for known leaked RSA blob, three prevention tests; fixed PEM test fixture and passed CI 38735471909 | verify latest main CI; coordinate RSA issue #2, actual production host, Upmind live contract, Auth PR #1 and database migration

- 2026-10-15 | ChatGPT | main | done (live provider/hosting gated) | Added mocked full Upmind HTTP service tests for paginated linking, empty/ambiguous search and provision; protected owner-bound five-minute Upmind token from caching/missing secret; CI green on code | verify final matching-SHA CI, then real Upmind brand/consumer and backend host; RSA rotation #2, Auth PR #1 and MongoDB TTL need coordinated access

- 2026-10-15 | ChatGPT | main | done (real Upmind verification pending) | Paginate and validate full Upmind customer search with consistent total; reject incomplete search and malformed IDs before linking/provisioning; add regression tests and five-doc handoff | verify final matching-SHA CI; validate real Upmind brand/tenant and coordinated RSA rotation #2; production host/DB and Auth PR #1 remain gated

- 2026-10-14 | ChatGPT | main | done (live Upmind validation pending) | Loaded hidden Upmind ID during phone OTP to avoid duplicate provisioning, cleared temporary encrypted password on known linked accounts, hardened legacy AES key/ciphertext validation, added tests and updated all five docs | check final matching-SHA CI, verify with real Upmind tenant and coordinate key rotation #2, Auth PR #1, confirmed production hosting and MongoDB TTL audit

- 2026-10-14 | ChatGPT | main | done (production gated; final CI pending) | JWKS now re-reads current public key with bounded cache; expired OTP cleanup conditionally matches stale hash; added concurrency regression tests | check exact latest CI SHA, confirm actual hosting and coordinate issue #2 key rotation, PR #1 Auth cutover and MongoDB TTL audit

- 2026-10-14 | ChatGPT | main | done (production gated) | Sign refresh JWT before atomic rotation; test replay/CAS/bad signer; add /health/version and tests; atomically limit legacy email OTP to 5 attempts and consume once; update CI and docs | verify final main CI, identify hosting, coordinate leaked-key rotation (#2), legacy Auth PR #1 and live DB index audit

- 2026-10-14 | ChatGPT | main | done (production access blocked) | Added read-only sessions TTL index auditor, unit tests, npm audit:sessions script and CI/docs checks | verify final CI SHA, then run against authorized production MongoDB; never migrate indexes without verified backup

- 2026-10-14 | ChatGPT | main | done (production blocked) | Fixed E.164/+1 phone normalization, OTP HTTP 400/cooldown/persistence/CSPRNG, configurable JWT kid with JWKS test, and offline release preflight; added regression tests and deployment docs | check final matching-SHA CI; coordinate exposed key rotation #2, Auth PR #1, MongoDB TTL and verified production hosting before deploying

- 2026-10-14 | ChatGPT | main | done (CI pending) | Enforced DB-backed verified JWT sessions; repaired session/user model, linked Upmind identity with exact brand and null-on-outage totals; deferred OTP provider initialization; added tests and 5 handoff docs; improved CI concurrency | check latest main CI; production workspace/host, key rotation #2, auth PR #1 and MongoDB TTL migration remain blocked

- 2026-10-14 | ChatGPT | main | done | Fixed refresh hashing/rotation, logout session binding, secure API key checks, exact Upmind matching, DB lifecycle, CORS/health, tests/CI and runbooks | deploy after Render workspace confirmation; rotate leaked signing key (#2), migrate TTL index, review auth retirement PR #1
- 2026-10-11 | cursor | cursor/tk-043-retire-mongo-login → #1 | PR | Retire register, login, OTP, and new Upmind sessions on the MongoDB backend | wait for review; legacy service stays active until this branch is deployed; no accounts deleted
- 2026-10-08 | claude (owner setup) | default branch | done | Added the work log rule, this log and the stop reminder | every agent follows AGENTS.md › Work log rule
