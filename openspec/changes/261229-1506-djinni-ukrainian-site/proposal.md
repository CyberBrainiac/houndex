# 261229-1506 — Ukrainian version of Djinni

Status: Implemented
Type: Bug fix
Depends on: none
Decisions: DU1–DU4 (`design.md` §1)

## Description

| #   | Actual behavior                                                                                                                   | Expected behavior                                                                            | Risk |
| --- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---- |
| 1   | The scraper saves no Djinni vacancy with a Ukrainian text. About half of the first result page is missing for `node.js` and `qa`. | The scraper saves each vacancy that the Ukrainian version of the site shows for the keyword. | High |

## What changes

- Each request to Djinni asks for the Ukrainian version of the site (DU1).
- The adapter knows the Ukrainian text of an empty search (DU2).
- The city names of Djinni are in Ukrainian, the same as on DOU (DU3).

## Impact

| Area      | Items                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                       |
| Files     | `apps/back/src/scrape/sites/djinni/djinni.adapter.ts`                                                           |
| Tests     | `djinni.adapter.spec.ts` and the fixture `no-results.html` in the same folder, NEW fixture `no-results-en.html` |
| Docs      | `docs/scraper-architecture.md` §4                                                                               |
| Database  | No migration. A saved Djinni posting gets the Ukrainian city names when the scraper sees it again               |
| Front app | No change in the code. The feed shows more vacancies and Ukrainian city names                                   |

## Validation

- [x] 1. Requirements and scenarios — 3 MODIFIED requirements with 13 scenarios in 1 delta (`djinni-adapter`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `listRequest()`, `parseList()`, `RequestSpec.headers` and the fixtures exist. `no-results-en.html` is marked NEW.
- [x] 3. No conflict — no other open change has a delta for `djinni-adapter`.
- [x] 4. Decisions — DU1: "Search request of Djinni". DU2: "Result page of Djinni". DU3: "Card of Djinni". DU4: the check after the release in the tasks.
- [x] 5. Tests — unit tests check all scenarios. The two texts and the header were tried on the real site (`design.md` §2).
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a bug report table with no history of the work.
- [x] 9. Change ID — `261229-1506` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — the change adds no endpoint, no Server Action and no page.
- [x] 12. Helpers — no helper fits, and the change adds no helper.
