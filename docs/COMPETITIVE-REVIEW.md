# Direct competitor review — Clerk (2026-12-06)

## Revalidation — 2026-12-11

Clerk's current official documentation was rechecked on 2026-12-11:

- **Session lifetime:** web sessions support maximum lifetime and inactivity timeout, and at least one setting must remain enabled. Newly created instances default to a 7-day maximum lifetime and inactivity timeout off; custom production lifetime and inactivity settings require a paid plan. Multi-session handling is separately configurable. [Clerk session options](https://clerk.com/docs/guides/secure/session-options).
- **Sensitive-action reverification:** session revocation is one of the listed sensitive actions; the default reverification window is 10 minutes and can be customized between 1 and 10 minutes. [Clerk reverification](https://clerk.com/docs/guides/secure/reverification).
- **Account protection:** sign-in security includes account lockout on failed sign-ins (on by default for new applications), Device Trust (on by default for apps created after 2025-11-14), and user-enumeration protections. Device Trust applies to password sign-ins from a new device when no MFA is enabled. [Sign-in security](https://clerk.com/docs/guides/protect/sign-in-security/overview) · [Device Trust](https://clerk.com/docs/guides/protect/device-trust).
- **Multi-tenant controls:** Organization memberships provide an active-organization context, roles and permissions; enterprise SAML/OIDC connections can be used for centrally managed access. [Organizations](https://clerk.com/docs/guides/organizations/overview) · [Roles and permissions](https://clerk.com/docs/guides/organizations/control-access/roles-and-permissions).

The TAKATAK legacy backend already implements owner-scoped session inventory/revocation with a 10-minute recent-authentication gate. The remaining product gaps (passkeys/MFA policy, organization/entitlement administration, structured security audit logs) belong to the canonical TAKATAK Auth/tenant layer, not a second identity authority in this legacy service. The feature and pricing caveats above are not assumptions that Clerk features are enabled or free in production. No provider, paid add-on or product integration was activated by this review.

---


## Scope and evidence

Reviewed Clerk's official, publicly accessible documentation on 2026-12-06. This is a feature comparison, not a claim that Clerk's paid add-ons or security guarantees are included in TAKATAK.

- Authentication surface: email, phone, OTP, social sign-in, passkeys, magic links, Web3 wallet and enterprise SSO; Clerk also documents adaptive MFA and configurable session lifetimes: [Clerk SignIn capabilities](https://clerk.com/components/sign-in).
- Session security: the same official page documents short-lived tokens with refresh, configurable maximum lifetime/inactivity timeout, device/IP rate limits and immediate unauthorized-sign-in notifications.
- Organization context and multi-tenant B2B: users can belong to multiple Organizations; sessions expose an active Organization, and Organization membership carries roles and permissions: [Organizations overview](https://clerk.com/docs/guides/organizations/overview).
- Fine-grained access: default and custom Organization roles/permissions, with role sets: [Roles and Permissions](https://clerk.com/docs/guides/organizations/control-access/roles-and-permissions).
- Observability: application logs provide an event audit trail for sign-ins, sign-ups, user changes, organization changes and more: [Application Logs](https://clerk.com/docs/guides/dashboard/logs/application-logs).

## TAKATAK backend source comparison

Verified in `takatakca/takatakbackend` source at main SHA `cce175614e388a85e787f457645b969fccff79bc` before the current feature change:

- Present: legacy phone/email OTP endpoints, JWT/JWKS, database-backed session validation, refresh-token rotation, logout, session expiry and an owner dashboard.
- Not evidenced in this repository: passkey/WebAuthn registration, TOTP or other MFA policy, enterprise SAML/OIDC/SCIM, Organization membership/role sets, structured application security audit-log API, adaptive device-risk controls.
- The service is explicitly a legacy API, not the master TAKATAK identity authority. Architecture decision D-002 keeps cross-product identity and entitlement authority in canonical TAKATAK Auth. Therefore do not invent a second organization directory or issue cross-product entitlements here.

## Feature selected and implemented

Clerk advertises session management and immediate session revocation. TAKATAK already stores active sessions but did not expose a self-service device/session inventory or revoke-other-sessions API. The useful, low-coupling parity feature added here is:

- `GET /user/sessions`: return active sessions belonging only to the authenticated user; mark the current session and paginate with a default/max page size of 50, deterministic keyset cursor, and explicit `hasMore` / `nextCursor`.
- `DELETE /user/sessions/:sessionId`: revoke one other active session, with owner and expiry checks; reject attempts to revoke the current session through this endpoint (use the existing logout route).
- `POST /user/sessions/revoke-others`: atomically revoke all other active sessions while preserving the current one.
- Both revocation actions require a server-verified session created within the last 10 minutes. Refreshing an access token does not extend this window because the check uses the immutable session `createdAt`. If the window has elapsed, the client must complete the existing sign-in/OTP flow again.

Clerk also requires reverification for session revocation (10-minute default). Its published guide notes that previously issued tokens can continue to pass local JWT verification for up to 60 seconds after server-side revocation; TAKATAK's existing middleware performs a database-backed session check on every protected API request, so a revoked session fails on its next protected request: [Clerk session security and revocation](https://clerk.com/articles/how-to-secure-monitor-and-revoke-user-sessions-with-clerk), [reverification](https://clerk.com/docs/guides/secure/reverification), [session options](https://clerk.com/docs/guides/secure/session-options).

Security properties: every endpoint uses the existing verified Bearer JWT middleware; SQL is parameterized; session IDs are validated; cross-account/nonexistent IDs return the same 404; responses are private/no-store; IP addresses and refresh-token hashes are never returned; revocation is enforced by the existing database-backed authorization check on subsequent requests. No new database schema, provider, paid plugin, purchase or external send is introduced.

## Remaining competitive opportunities — not claimed complete

1. Add passkeys/WebAuthn and adaptive MFA (TOTP/recovery codes) in the canonical TAKATAK Auth service, with secure enrollment, recovery and step-up policy.
2. Add append-only security event/audit logs with redaction, retention and owner-scoped access.
3. Add organization/team roles and fine-grained entitlements in the canonical identity/tenant service, not this legacy backend.
4. Evaluate enterprise SAML/OIDC and SCIM only against confirmed TAKATAK customer demand and an approved provider/operating model.
5. Add device/IP abuse detection and risk-based throttling without disclosing sensitive risk signals.

These are product/architecture gaps, not features silently activated by this repository. Do not purchase add-ons or enable external providers without item-specific owner approval.


## 2026-12-14 update — Auth0 and FusionAuth benchmark; Clerk cross-check

This is a capability comparison only. It does not authorize a provider migration, add-on purchase or production configuration change.

- **Clerk:** session tokens document standard claims including `iss`, `sub`, `sid`, `exp` and active Organization context. Clerk's session-revocation write-up describes short-lived session tokens and the bounded window in which a previously issued token can still pass local verification after server-side revocation. Its Organization model provides membership, active-organization context, roles and permissions. Sources: https://clerk.com/docs/guides/sessions/session-tokens and https://clerk.com/articles/how-to-secure-monitor-and-revoke-user-sessions-with-clerk
- **Auth0:** tenant JWKS may contain current, next-in-queue and previously-used signing keys; consumers should validate against the published key set. The previous key can be revoked after clients have refreshed caches and tokens have expired. Source: https://support.auth0.com/center/s/article/Tenant-Signing-Key-Rotation
- **FusionAuth:** tenant JWT settings expose tenant-specific signing and verification keys; one-time-use refresh tokens can rotate, and reuse outside a deliberately small grace period can revoke the token chain. It also documents session revocation and refresh-token events. Sources: https://fusionauth.io/docs/concepts/types/tenants/jwt and https://fusionauth.io/docs/security/clients/oauth-client-security and https://fusionauth.io/docs/authentication/sessions/revoke-sessions

### TAKATAK application

1. Keep canonical TAKATAK Supabase Auth as the sole identity authority; do not activate LIVEID-TAKATAK as a parallel issuer.
2. Adopt the interoperability controls: exact issuer/audience/algorithm validation, tenant-specific authorization context, one-use refresh/handoff credentials, explicit session revocation and auditable events.
3. Normal key rollover can use a controlled overlap only when the old key is trustworthy. TAKATAK's former legacy private key was exposed; it must not remain accepted as a normal overlap key. Require each consumer to refresh/restart and prove new-KID acceptance plus old-key rejection.
4. Keep tenant membership, roles and entitlements in the canonical identity/tenant layer or server-side membership records, not in a second backend-owned identity directory.
5. Existing PR #39 provides local session inventory/revocation parity, but CI and ephemeral Compose health checks do not establish production deployment, user-facing organization management or audit-log retention.

No competitor provider was connected, no add-on purchased, no production setting changed and no customer session was created or revoked.
