# Live refresh/logout test protocol (backend.takatak.ca)

Only missing inputs: backend.takatak.ca allowed for the session, and one **controlled account** (created for the test, never a customer, passed through a secure channel, never written to git or chat). No reset of any account.

## Step 0 - read-only (no account)
```bash
BASE_URL=https://backend.takatak.ca EXPECTED_SHA=$(git rev-parse origin/main) EXPECTED_KID=<approved-kid> node scripts/verify-rotation.js
```
PASS needed: /health/live, /health/ready, /health/version = full main SHA, JWKS one RS256 key, key and kid not legacy.

## Step 1 - scripted (recommended)
```bash
BASE_URL=https://backend.takatak.ca LIVE_TEST_EMAIL=<controlled account> LIVE_AUTH_CONFIRM_SEND=yes node scripts/live-auth-check.js --send-otp
```
The script accepts only the exact production origin `https://backend.takatak.ca`. Login sends an OTP only after Matt explicitly approves this specific controlled account and both explicit opt-ins are present (`LIVE_AUTH_CONFIRM_SEND=yes` and `--send-otp`); otherwise it exits before any request. The owner types the 6-digit code at a hidden interactive TTY prompt. It then prints PASS/FAIL with status codes only. Tokens, cookies, the code and the address are never printed. Unit-tested with a fake server (`test/liveAuthTest.test.js`).
Note from the code: login is code-based (`/auth/login` then `/auth/verify-otp`); the session is the `sid` + `refresh_token` cookies, and logout deletes the session, so a refresh after logout is 401.

## Step 1 manual equivalent (cookie jar only, tokens never printed)
1. `POST /auth/login` (+ `/auth/verify-otp` if required) → expect 200 and a `refresh_token` cookie (HttpOnly).
2. `POST /auth/refresh` with the cookie → 200, new access token; cookie rotated.
3. Replay the OLD cookie → 401 `Invalid refresh credentials`.
4. `GET /user/sessions` with the new access token → current session listed.
5. `POST /auth/logout` → 200, cookie cleared.
6. `POST /auth/refresh` with the post-logout cookie → 401.
7. `GET /user/dashboard` with the old access token after logout: expect 401; any other status fails certification.

## Evidence to record
Status codes only, timestamp, SHA from /health/version. Never paste tokens, cookies or the account password.
After: any account revocation/deletion requires separate explicit Matt authorization. No email or LIVE test under the current no-send order.
