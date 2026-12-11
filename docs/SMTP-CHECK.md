# TK-BE-008 real SMTP check (owner-run on the runtime that holds the SMTP_* variables)

```bash
node scripts/smtp-check.js                      # config + connect/TLS/AUTH handshake; sends NO mail
SMTP_TEST_TO=<test mailbox> SMTP_CONFIRM_SEND=yes node scripts/smtp-check.js --send-test   # exactly one delivery
```
Output is PASS/FAIL only; host, user, password, address and the random code are never printed.
Completion: handshake PASS, then the owner confirms the single mail arrived (receipt = TK-BE-008 evidence; a Gmail-API substitute does not count).
Unit-tested with a fake transport (`test/smtpCheck.test.js`): nothing is sent unless both variables and explicit --send-test are supplied.
