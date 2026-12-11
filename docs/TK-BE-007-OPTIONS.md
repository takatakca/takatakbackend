# TK-BE-007 options and recommendation (read-only analysis)

Evidence (main f0c1445): `utils/phoneUtils.js` rejects 0-prefixed national numbers unless +234 is given;
`scripts/check-archive.js` counts them (`national_0_prefixed`) and only simulates 0→+234;
`utils/crypto.js` encrypt/decrypt is still used by `controller/Auth.js` (store) and `services/upmindService.js` (decrypt to create the Upmind client).

## A. 0→+234 mapping
| Option | Effect | Risk |
|---|---|---|
| 1. Blanket 0→+234 | every 0-prefixed number becomes Nigerian | wrong for any non-Nigerian client; unique-phone collisions |
| 2. Per-record, only where the archive shows a Nigerian marker (country/currency/address) | exact, reversible | needs a marker field |
| 3. Keep rejecting; users re-enter number with country code | no wrong data | friction |

**Recommendation: option 2, falling back to 3.** Run `npm run check:archive` on the real archive; read `nigerianRuleSimulation` (count, collisions). Apply the rule only if collisions = 0 and every affected row has a Nigerian marker; otherwise leave those rows unverified so users re-enter the number at next login. Never apply blindly.

## B. Reversible passwords (`encryptedPassword`)
| Option | Effect | Risk |
|---|---|---|
| 1. Keep | Upmind creation keeps working | a leaked encryption key exposes every password |
| 2. Stop storing new ones; generate a random Upmind password and rely on reset | no reversible secret | needs Upmind reset flow to be confirmed |
| 3. Stop + purge existing column after migration | removes the exposure | irreversible; backup first |

**Recommendation: option 2 now, option 3 once Upmind provisioning works without the stored password and a backup exists.** To confirm (not verified here): Upmind accepts a random initial password and users can reset it. Do not purge before that.

## Order of work
1. Real-DB audit (docs/READONLY-DB-AUDIT.md) and `check:archive` (owner gestures).
2. Decide A and B from the numbers.
3. Code change in one branch + tests + PR; never reset anything.
