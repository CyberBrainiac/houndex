# 261229-1508 — Freshness of Happy Monday vacancies

Status: Implemented
Type: Bug fix
Depends on: 261229-1507 (a feed page with only old cards does not stop the read)
Decisions: HD1–HD3 (`design.md` §1)

## Description

| #   | Actual behavior                                                                                                                 | Expected behavior                                                        | Risk |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ---- |
| 1   | The feed shows Happy Monday vacancies that are months old as fresh. Of 239 vacancies, 198 were published more than 14 days ago. | The feed shows a Happy Monday vacancy for 14 days after its publication. | High |

## What changes

- A Happy Monday vacancy has no update date of the site: its age counts from its publication (HD1).
- The saved vacancies get the correct age in the first cycle after the release (HD2).

## Impact

| Area      | Items                                                                                        |
| --------- | -------------------------------------------------------------------------------------------- |
| Endpoints | `GET /vacancies`: no Happy Monday vacancy that is older than 14 days                         |
| Files     | `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts`                              |
| Tests     | `happymonday.adapter.spec.ts` in the same folder, `apps/back/test/vacancy-ingest.db-spec.ts` |
| Docs      | `docs/scraper-architecture.md` §1, §4 and §6                                                 |
| Database  | No migration. The column `site_updated_at` of the Happy Monday postings becomes `null`       |
| Front app | No change in the code                                                                        |

## Validation

- [x] 1. Requirements and scenarios — 1 ADDED requirement with 3 scenarios in 1 delta (`happymonday-adapter`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `toPosting()`, `isFreshPosting()`, `save()`, `matchFeed()` and the test files exist.
- [x] 3. No conflict — change `261229-1511` adds another requirement to `happymonday-adapter`. "Card of Happy Monday" gives no update date, so it does not change.
- [x] 4. Decisions — HD1: "Age of a Happy Monday vacancy". HD2: the scenario "Saved posting loses the update date". HD3: "Fresh posting" of `vacancy-freshness` does not change.
- [x] 5. Tests — unit tests and a database test check all scenarios.
- [x] 6. Migration — none. The ingest writes the correct dates (HD2).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a bug report table with no history of the work.
- [x] 9. Change ID — `261229-1508` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint, Server Action or page.
- [x] 12. Helpers — no helper fits, and the change adds no helper.
