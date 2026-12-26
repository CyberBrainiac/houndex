# 261225-1319 — Frequency only for Telegram

Status: Draft
Type: Feature
Depends on: 261226-1414 (the parts `Email` and `Telegram` of the page)
Decisions: NF1, NF2 (`design.md` §1)

## Description

The page `/settings/notifications` tells when the Telegram bot sends new vacancies 2 times a day: after each search. The name of the group tells that the frequency is only for Telegram.
The Telegram part works with demo data and sends no message.

## What changes

- The group `Frequency` has the name `Frequency in Telegram` (NF1).
- The option `2 times a day` has the label `2 times a day, after each search` (NF2).

## Impact

| Area              | Items                                                               |
| ----------------- | ------------------------------------------------------------------- |
| Endpoints         | No change                                                           |
| Pages             | `/settings/notifications`                                           |
| Files (front app) | `apps/front/src/features/notifications/telegram-frequency-form.tsx` |
| Tests             | `telegram-frequency-form.spec.tsx` in the same folder               |
| Docs              | No change                                                           |
| Database          | No change                                                           |
| Front app         | The labels of the frequency                                         |

## Validation

- [x] 1. Requirements and scenarios — 1 MODIFIED requirement with 3 scenarios in 1 delta (`settings-pages`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — change `261226-1414` makes the form and its test.
- [x] 3. No conflict — the change modifies "Telegram frequency" of change `261226-1414`, which comes before it.
- [x] 4. Decisions — NF1 and NF2 are in the requirement and in the tasks.
- [x] 5. Tests — the unit tests check all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261225-1319` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — The change adds no endpoint, no Server Action and no page.
- [x] 12. Helpers — No helper fits, and the change adds no helper.
