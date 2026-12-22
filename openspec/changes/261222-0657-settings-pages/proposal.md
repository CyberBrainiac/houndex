# 261222-0657 — Settings pages

Status: Implemented
Type: Feature
Depends on: 261222-0653 (the demo store, `ConfirmButton`), 261222-0654 (the date helpers), 261222-0651 (`Session`, `endSession()`)
Decisions: SG1–SG8 (`design.md` §1)

## Description

A customer manages the account on three pages. The account page shows the name and the email, and deletes the account. The notifications page connects Telegram and sets how often a digest of new vacancies comes. The agent access page makes and revokes the tokens that let an AI agent read the vacancies of the customer.
The pages work with demo data: they send no message and make no real token.

## What changes

- The page `/settings` shows the data of the session and the deletion of the account (SG1, SG2).
- The page `/settings/notifications` has the Telegram connection, the email digest and the frequency (SG3, SG4).
- The page `/settings/agent-access` shows the tokens, makes a new token and revokes a token (SG5–SG7).

## Impact

| Area              | Items                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints         | No change                                                                                                                                                                                                                                  |
| Pages             | `/settings`, `/settings/notifications`, `/settings/agent-access`                                                                                                                                                                           |
| Files (front app) | NEW `apps/front/src/features/account/`, NEW `apps/front/src/features/notifications/`, NEW `apps/front/src/features/agent-access/`, `apps/front/src/lib/demo/demo-data.ts`, `apps/front/src/lib/demo/demo-store.ts`, the 3 `page.tsx` files |
| Tests             | NEW specs next to the new files                                                                                                                                                                                                            |
| Docs              | No change                                                                                                                                                                                                                                  |
| Database          | No change                                                                                                                                                                                                                                  |
| Front app         | The customer manages the account, the notifications and the tokens in the demo mode                                                                                                                                                        |

## Validation

- [x] 1. Requirements and scenarios — 6 ADDED requirements with 16 scenarios in 1 delta (`settings-pages`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ConfirmButton` comes with change `261222-0653`, `Session` and `endSession()` with change `261222-0651`. The new files are marked NEW.
- [x] 3. No conflict — all requirements are ADDED, with names that no other delta and no spec has.
- [x] 4. Decisions — SG1–SG8 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. New terms: Digest, Agent token.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261222-0657` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — A wrong token name, no token text in the list and no token in the log have scenarios. No session has a scenario in change `261222-0652`. The change adds no endpoint, so the back changes add the cases "other user" and "cross-site request".
- [x] 12. Helpers — `collapseSpaces()` and the date helpers of change `261222-0654` are in use. No new helper.
