# Read-only audit of the real database (TK-BE-004 / TK-BE-024)

Owner gesture: run these against the real PostgreSQL through an environment variable.
Nothing here prints a key, token, hash, email or phone; every query returns counts only.

## Run (read-only)

```bash
# Use a database role that only has SELECT. The URL stays in the environment, never in git or chat.
export DATABASE_URL='<read-only connection string>'
npm run audit:sessions                 # expiry index + expired session count (JSON, writes nothing)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -X --set=default_transaction_read_only=on -f docs/READONLY-DB-AUDIT.sql
```

Expected: `audit:sessions` prints `{"total":..,"expired":..,"expiryIndex":true,"healthy":true}`; exit 2 means the expiry index is missing/wrong.

## Queries (docs/READONLY-DB-AUDIT.sql)

See that file. Each result is one row of counts:
1. schema version = 1 and tables present;
2. users: total, verified, with `encryptedPassword` (reversible, TK-BE-007), with legacy `password` (bcrypt), phones not matching +E.164, duplicate lowercase emails;
3. sessions: total, expired, revoked, `refreshHash` that is 64-hex (SHA-256) vs other (legacy bcrypt `$2…`), users with the legacy `refreshToken` column set;
4. Upmind: users without `upmindClientId`, with `upmindRetryNeeded`, with a stale provision lock.

## Reading the result

| Finding | Meaning | Action |
|---|---|---|
| bcrypt-format `refreshHash` > 0 | old sessions still readable by the migration path | wait for refresh TTL, then remove bcrypt compare |
| `refreshToken` column not null | legacy plaintext/legacy token column in use | clear in a reviewed migration |
| `encryptedPassword` > 0 | reversible passwords exist | see docs/TK-BE-007-OPTIONS.md |
| phones not +E.164 | impossible under the CHECK constraint | investigate the import path |
