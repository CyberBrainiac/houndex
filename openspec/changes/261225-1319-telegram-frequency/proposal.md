# 261225-1319 — Frequency only for Telegram

Status: Draft
Type: Feature
Depends on: none
Decisions: NF1–NF4 (`design.md` §1)

## Description

A customer chooses how often the Telegram bot sends new vacancies: 2 times a day, 1 time a day or 1 time in 2 days. The email digest has no choice: it comes 1 time a day at most.
Today one frequency applies to the two channels. The email service has a low daily limit, and Telegram can send more messages.
The page works with demo data and sends no message.

## What changes

- The page `/settings/notifications` has the group `Frequency in Telegram` in place of the group `Frequency` (NF1, NF3).
- The option `2 times a day` tells the time of the messages: after each search (NF2).
- A text below the email checkbox tells that the email digest comes 1 time a day (NF4).

## Impact

| Area              | Items                                                                                                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                              |
| Pages             | `/settings/notifications`                                                                                                                                                              |
| Files (front app) | `apps/front/src/features/notifications/notifications.api.ts`, `notification-settings-form.tsx` and `notifications-view.tsx` in the same folder, `apps/front/src/lib/demo/demo-data.ts` |
| Tests             | `notification-settings-form.spec.tsx`, `telegram-connection.spec.tsx` in the same folder                                                                                               |
| Docs              | `docs/domain-and-email-setup.md` §8.2                                                                                                                                                  |
| Database          | No change                                                                                                                                                                              |
| Front app         | The customer sets the frequency of Telegram only                                                                                                                                       |

## Validation

- [x] 1. Requirements and scenarios — 1 MODIFIED requirement with 4 scenarios in 1 delta (`settings-pages`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — all files and functions exist in the code. The type `TelegramFrequency` and the field `telegramFrequency` are marked NEW in `design.md` §2.
- [x] 3. No conflict — no other change is open.
- [x] 4. Decisions — NF1–NF4 are each in the requirement and in the tasks.
- [x] 5. Tests — the unit tests check all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261225-1319` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — The change adds no endpoint, no Server Action and no page.
- [x] 12. Helpers — No helper fits, and the change adds no helper.
