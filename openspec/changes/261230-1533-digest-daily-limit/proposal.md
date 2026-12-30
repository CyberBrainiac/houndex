# 261230-1533 — Daily limit of the email digests

Status: Draft
Type: Feature
Depends on: none
Decisions: DL1–DL3 (`design.md` §1)

## Description

Houndex sends 60 email digests a day at most. The other customers get their digest on the next day, with no lost vacancy.
The free plan of Resend permits 100 emails a day for all types. The digests of the evening can use them all, and then no person can get a sign-in code until the night.

## What changes

- `EmailDigestJob` stops after 60 sent digests of a day (DL1, DL2).
- The developer gets an alert when the limit stops the job (DL3).

## Impact

| Area      | Items                                            |
| --------- | ------------------------------------------------ |
| Endpoints | No change                                        |
| Files     | `apps/back/src/email-digest/email-digest.job.ts` |
| Tests     | `apps/back/test/email-digest.db-spec.ts`         |
| Docs      | `docs/mailer-architecture.md`                    |
| Database  | No change                                        |
| Front app | No change                                        |

## Validation

- [x] 1. Requirements and scenarios — `email-digest` (1 requirement, 4 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `EmailDigestJob`, `email_digest` and the alert `email.stopped` exist. The other names are marked NEW.
- [x] 3. No conflict — no open change modifies `email-digest`.
- [x] 4. Decisions — DL1 to DL3: "Daily limit of the digests".
- [x] 5. Tests — database tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense; no new term.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1533` is the only folder with this ID.
- [x] 10. Diagrams — no diagram in the change.
- [x] 11. Security scenarios — no new endpoint, Server Action or page.
- [x] 12. Helpers — no new helper.
