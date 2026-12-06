CREATE SCHEMA takatak_backend;

CREATE TABLE takatak_backend.users (
  _id text PRIMARY KEY CHECK (_id <> ''),
  "firstName" text NOT NULL CHECK (btrim("firstName") <> ''),
  "lastName" text NOT NULL CHECK (btrim("lastName") <> ''),
  email text NOT NULL UNIQUE CHECK (email = lower(btrim(email)) AND email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  phone text NOT NULL UNIQUE CHECK (phone ~ '^[+][1-9][0-9]{1,14}$'),
  username text UNIQUE,
  password text,
  "encryptedPassword" text,
  "regTokenExpires" timestamptz,
  "isVerified" boolean NOT NULL DEFAULT false,
  "verifiedAt" timestamptz,
  userotp text,
  "otpAttempts" integer NOT NULL DEFAULT 0 CHECK ("otpAttempts" >= 0),
  "lastOtpRequestedAt" timestamptz,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('admin','user')),
  "upmindClientId" text,
  "upmindRetryNeeded" boolean NOT NULL DEFAULT false,
  "upmindProvisionLock" text,
  "upmindProvisionLockExpiresAt" timestamptz,
  "upmindProvisionAttemptedAt" timestamptz,
  "phoneVerified" boolean NOT NULL DEFAULT false,
  "refreshToken" text,
  "lastAction" text DEFAULT 'register' CHECK ("lastAction" IN ('login','register')),
  "lastActionAt" timestamptz DEFAULT now(),
  activity jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(activity) = 'array'),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE takatak_backend.sessions (
  _id uuid PRIMARY KEY,
  "userId" text NOT NULL REFERENCES takatak_backend.users(_id) ON DELETE CASCADE,
  "refreshHash" text NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "lastActivity" timestamptz NOT NULL DEFAULT now(),
  "expiresAt" timestamptz NOT NULL,
  revoked boolean NOT NULL DEFAULT false,
  "deviceInfo" text,
  ip text
);
CREATE INDEX sessions_expiry_idx ON takatak_backend.sessions ("expiresAt");
CREATE INDEX sessions_owner_idx ON takatak_backend.sessions ("userId");
CREATE TABLE takatak_backend.schema_version (version integer PRIMARY KEY);
INSERT INTO takatak_backend.schema_version VALUES (1);
CREATE TABLE takatak_backend.archive_import (digest text PRIMARY KEY, imported_at timestamptz NOT NULL DEFAULT now());
