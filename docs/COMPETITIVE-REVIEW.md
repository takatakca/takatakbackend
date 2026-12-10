## Revalidation — 2026-12-10

Clerk's current official docs were rechecked on 2026-12-10. Session controls cover maximum lifetime and inactivity; sensitive session revocation uses reverification with a default 10-minute window; current sign-in security docs include account lockout and Device Trust; Organizations support role/permission sets. References: [session options](https://clerk.com/docs/guides/secure/session-options), [reverification](https://clerk.com/docs/guides/secure/reverification), [sign-in security](https://clerk.com/docs/guides/protect/sign-in-security/overview), [Organizations](https://clerk.com/docs/guides/organizations/overview), [roles and permissions](https://clerk.com/docs/guides/organizations/control-access/roles-and-permissions).

The current repository already implements owner-scoped session listing/revocation and a 10-minute recent-authentication gate. Remaining gaps belong to canonical TAKATAK Auth: passkeys/MFA, enterprise/organization entitlements and durable security audit logs. This revalidation does not recommend a new provider, paid plan or parallel identity store. The external live probe remains blocked; this is a product/source comparison only.

---

# Direct competitor review — Clerk (2026-12-06)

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

- `GET /user/sessions`: return up to 50 unexpired, non-revoked sessions belonging only to the authenticated user; mark the current session.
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
