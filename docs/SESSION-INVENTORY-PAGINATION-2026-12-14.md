# Session inventory pagination — 2026-12-14

## Scope
Independent TAK Auth backend hardening. The existing active-session inventory selected only the newest 50 rows and returned no cursor or truncation indicator. This made older active devices invisible to the user, even though revoke-other-sessions remained owner-scoped at the database layer.

## Change on this draft branch
- Added bounded keyset pagination to `Session.listActiveForUser` (default/max 50, min 1).
- Uses stable descending tuple order `("lastActivity", _id)`; the cursor retains PostgreSQL timestamp microseconds to avoid page-boundary loss from JavaScript millisecond Date precision.
- Query remains parameterized and constrained to the authenticated owner, non-revoked rows and unexpired sessions.
- Controller accepts only a strict base64url cursor containing exactly a UUID and canonical UTC timestamp; invalid page size/cursor returns HTTP 400 before database access.
- Response remains backward-compatible and adds `hasMore` and `nextCursor`. It continues to expose only safe device fields; IP and refresh hashes are excluded.
- Revoke-one and revoke-others semantics are unchanged. Revoke-others remains a single owner-scoped database operation and preserves the current session.

## Regression coverage added
- More than 50 sessions: first page indicates truncation and supplies a usable cursor; second page reaches older sessions.
- Disposable PostgreSQL 16 end-to-end integration now inserts 51 synthetic sessions with an identical microsecond timestamp, fetches both pages through the HTTP endpoint, and asserts 52 unique IDs (including the real test session), no duplicate/omitted synthetic IDs, and no IP/refresh-hash leakage.
- Cursor canonicalization, malformed/extra cursor fields, invalid limits and invalid model options fail closed.
- SQL ownership, expiry, revocation filter, deterministic ordering, tuple cursor, parameterization and sensitive-column exclusion.
- Existing current-session preservation, reauthentication, foreign/nonexistent ID indistinguishability and safe response-field checks retained.

## Verification status
- Source changes committed to `fix/session-inventory-pagination-20261214`.
- Initial corrected head `135cba5c6c63022ec9b9320432c7465820a4743f` passed exact-head Backend CI run `49226004969` (unit suite, PostgreSQL 16 integration, credential guard, syntax, Compose health smoke and cleanup). A further real-PostgreSQL pagination integration test was added, then verified on final PR head `c42dac839323d583ee1f555a092736a3029d2a1a`: exact-head CI run `49226280027` COMPLETED/SUCCESS, including all unit tests, PG16 HTTP integration, credential guard, syntax, Compose smoke and cleanup. No local test execution is claimed.
- No merge, production deployment, database access, session revocation, account change, OTP/email/SMS, reset, key operation or external send performed.
- Existing PRs #36–#38 remain untouched. V1 remains read-only in this workstream.

## Acceptance / remaining
1. Exact-head Backend CI must pass, including unit tests, PostgreSQL 16 integration, credential guard and Compose smoke.
2. Review API compatibility with the V1 session-device UI and any other consumers before merge.
3. Production deployment and live session behavior remain unverified; no deploy is initiated by this branch.
4. Separately, authorized production backup/restore, SELECT-only audit and account/session archive reconciliation remain owner/operator gates.
