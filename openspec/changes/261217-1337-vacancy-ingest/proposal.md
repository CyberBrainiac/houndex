# 261217-1337 — Vacancy ingest

Status: Implemented
Type: Feature
Depends on: 261217-1324 (`site_query`, enum `Site`), 261217-1331 (`VACANCY_SINK`, `PostingDraft`)
Decisions: VI1–VI11 (`design.md` §1)

## Description

The scraper keeps each vacancy of a site as one posting. When a site shows the same vacancy again, the posting gets the new text and dates, and no second row is made. The system also records which site query found each posting, so a user can see the keywords that found a vacancy (MVP-09). For a feed site, the system finds the postings of each keyword locally.
Today the scrape engine gives the vacancies to a sink that saves nothing.

## What changes

- NEW tables `vacancy`, `vacancy_posting`, `posting_match` and NEW enum `PostingStatus` (VI1).
- NEW `IngestService` binds `VACANCY_SINK` (VI2).
- `save()`: one transaction for each draft; a new posting gets its own vacancy; a known posting gets the new dates, and the new text when its content hash is different (VI3–VI7).
- `needDetail()`: only an unknown posting needs its vacancy page (VI8).
- `matchFeed()`: the keyword as a whole word in the title or in a category of a fresh posting (VI9, VI10).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                          |
| Files     | `apps/back/prisma/schema.prisma`, NEW migration `apps/back/prisma/migrations/<timestamp>_vacancy_ingest/` (`migration.sql`, `down.sql`), NEW `apps/back/src/vacancy/` (`vacancy.module.ts`, `ingest.service.ts`, `content-hash.ts`, `keyword-pattern.ts`), `apps/back/src/scrape/scrape.module.ts` |
| Tests     | NEW `apps/back/src/vacancy/content-hash.spec.ts`, NEW `apps/back/test/vacancy-ingest.db-spec.ts`                                                                                                                                                                                                   |
| Docs      | `openspec/project.md` §3, `openspec/README.md` §10, `docs/scraper-architecture.md` §6.1 and §7                                                                                                                                                                                                     |
| Database  | NEW enum `PostingStatus`, NEW tables `vacancy`, `vacancy_posting`, `posting_match`                                                                                                                                                                                                                 |
| Front app | No change                                                                                                                                                                                                                                                                                          |

## Validation

- [x] 1. Requirements and scenarios — capability `vacancy-ingest` (NEW): 6 ADDED requirements, 15 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `site_query`, `Site` (change `261217-1324`), `VACANCY_SINK`, `PostingDraft` (change `261217-1331`) exist in those changes. The tables, the enum, the module and its files are marked NEW.
- [x] 3. No conflict — this change implements the port of change `261217-1331`; it modifies no requirement. The cross-site deduplication change comes later and modifies "New posting".
- [x] 4. Decisions — VI1, VI4: "New posting". VI3: "New posting" (one transaction) and the flowchart. VI5: "Known posting". VI6: "Content hash". VI7: "Posting matches". VI8: "Postings that need a vacancy page". VI9, VI10: "Keyword match of a feed site". VI2, VI11: tasks.
- [x] 5. Tests — the database tests check the rows and the states; a unit test checks the hash. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql` (rule of change `261217-1318`, DB8).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms "Posting", "Canonical vacancy", "Posting match", "Content hash" are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1337` is the only folder with this ID.
- [x] 10. Diagrams — the flowchart of `design.md` §3 follows `diagrams.md`: one start, one end, `yes` first, no crossed lines.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. The keyword goes to SQL as a parameter (SEC-03.1); "Special characters of a keyword are plain text" checks the escape. The log has no vacancy text and no HR e-mail (SEC-10.6).
- [x] 12. Helpers — `collapseSpaces()` (change `261217-1324`) is not needed here: the drafts come normalized. No new shared helper: the hash and the pattern know the vacancy feature.
