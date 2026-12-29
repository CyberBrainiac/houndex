# 261229-1511 — Special characters in titles and wrong cities

Status: Implemented
Type: Bug fix
Depends on: none
Decisions: TC1–TC4 (`design.md` §1)

## Description

| #   | Actual behavior                                                                                                             | Expected behavior                                                      | Risk |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---- |
| 1   | A Happy Monday title shows `R&amp;D`.                                                                                       | The title shows `R&D`.                                                 | Low  |
| 2   | A DOU vacancy shows a part of the company name or the country as its city, for example `Inc.`, `1 корпус НГУ` or `Ukraine`. | The vacancy shows only real cities, and the company has its full name. | Low  |

## What changes

- The Happy Monday adapter decodes the special characters of the title, the company, the cities and the categories (TC1).
- The DOU adapter knows which part of a title is a place (TC2, TC3).

## Impact

| Area      | Items                                                                                                          |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                      |
| Files     | `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts`, `apps/back/src/scrape/sites/dou/dou-title.ts` |
| Tests     | `happymonday.adapter.spec.ts`, `dou.adapter.spec.ts`                                                           |
| Docs      | `docs/scraper-architecture.md` §4                                                                              |
| Database  | No migration. A saved posting gets the correct text when the scraper sees it again                             |
| Front app | No change                                                                                                      |

## Validation

- [x] 1. Requirements and scenarios — 2 ADDED requirements with 6 scenarios in 2 deltas (`happymonday-adapter`, `dou-adapter`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `toPosting()`, `htmlToText()`, `parseDouTitle()` in `dou-title.ts` and the test files exist.
- [x] 3. No conflict — change `261229-1508` adds another requirement to `happymonday-adapter`. The scenarios of "Card of Happy Monday" and "Card of DOU" stay correct.
- [x] 4. Decisions — TC1: "Plain text of Happy Monday". TC2, TC3: "Places of a DOU title". TC4: the rule of TC2 has no list.
- [x] 5. Tests — unit tests check all scenarios. The place rule was tried on 190 real titles.
- [x] 6. Migration — none. The ingest writes the correct text for a new content hash.
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a bug report table with no history of the work.
- [x] 9. Change ID — `261229-1511` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint, Server Action or page.
- [x] 12. Helpers — the change uses `htmlToText()`. No new helper.
