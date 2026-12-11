-- Read-only. Counts only: no email, phone, hash or token is selected.
SET default_transaction_read_only = on;
SELECT (SELECT max(version) FROM takatak_backend.schema_version) AS schema_version,
       to_regclass('takatak_backend.users') IS NOT NULL AS users_table,
       to_regclass('takatak_backend.sessions') IS NOT NULL AS sessions_table;
SELECT count(*) AS users_total,
       count(*) FILTER (WHERE "isVerified") AS verified,
       count(*) FILTER (WHERE "encryptedPassword" IS NOT NULL) AS with_reversible_password,
       count(*) FILTER (WHERE password IS NOT NULL) AS with_password_hash,
       count(*) FILTER (WHERE phone !~ '^[+][1-9][0-9]{1,14}$') AS phone_not_e164,
       count(*) FILTER (WHERE "refreshToken" IS NOT NULL) AS with_legacy_refresh_column
FROM takatak_backend.users;
SELECT count(*) - count(DISTINCT lower(btrim(email))) AS duplicate_emails FROM takatak_backend.users;
SELECT count(*) AS sessions_total,
       count(*) FILTER (WHERE "expiresAt" <= now()) AS expired,
       count(*) FILTER (WHERE revoked) AS revoked,
       count(*) FILTER (WHERE "refreshHash" ~ '^[0-9a-f]{64}$') AS sha256_hash,
       count(*) FILTER (WHERE "refreshHash" ~ '^[$]2[aby][$]') AS legacy_bcrypt_hash
FROM takatak_backend.sessions;
SELECT count(*) FILTER (WHERE "upmindClientId" IS NULL) AS no_upmind_client,
       count(*) FILTER (WHERE "upmindRetryNeeded") AS upmind_retry,
       count(*) FILTER (WHERE "upmindProvisionLockExpiresAt" < now()) AS stale_provision_lock
FROM takatak_backend.users;
