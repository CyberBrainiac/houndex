# 261217-1354 — Cross-site deduplication

Status: Implemented
Type: Feature
Depends on: 261217-1337 (`vacancy`, `IngestService.save()`)
Decisions: CD1–CD6 (`design.md` §1)

## Description

The same vacancy is often published on Djinni and on DOU. The system links these postings to one canonical vacancy, so a user sees the vacancy one time, with a note "also published on" (MVP-03). The link uses the normalized company and title. A vacancy with no company also uses the publication date. A vacancy that nobody saw for 14 days is not joined, because a repost after months is a new vacancy.
Today each new posting gets its own vacancy.

## What changes

- NEW column `vacancy.dedup_key` with an index (CD1).
- NEW `dedupKey()` with the normalization of the company and the title (CD2).
- MODIFIED "New posting": a new posting links to a candidate vacancy of its key, under a lock of the key (CD3, CD4).
- A later change of a posting does not move it to another vacancy (CD5).

## Impact

| Area      | Items                                                                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                       |
| Files     | `apps/back/prisma/schema.prisma`, NEW migration `apps/back/prisma/migrations/<timestamp>_vacancy_dedup_key/` (`migration.sql`, `down.sql`), NEW `apps/back/src/vacancy/dedup-key.ts`, `apps/back/src/vacancy/ingest.service.ts` |
| Tests     | NEW `apps/back/src/vacancy/dedup-key.spec.ts`, `apps/back/test/vacancy-ingest.db-spec.ts`                                                                                                                                       |
| Docs      | `openspec/README.md` §10, `docs/scraper-architecture.md` §7                                                                                                                                                                     |
| Database  | NEW column `vacancy.dedup_key` with an index                                                                                                                                                                                    |
| Front app | No change                                                                                                                                                                                                                       |

## Validation

- [x] 1. Requirements and scenarios — capability `vacancy-ingest`: 1 MODIFIED requirement ("New posting", 1 scenario), 4 ADDED requirements, 10 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `vacancy`, `IngestService`, `save()` (change `261217-1337`) and `collapseSpaces()` (change `261217-1324`) exist in those changes. `dedup_key` and `dedup-key.ts` are marked NEW.
- [x] 3. No conflict — "New posting" of the open change `261217-1337` is MODIFIED here with its full text. No other open change modifies it.
- [x] 4. Decisions — CD1, CD3: "New posting" and the migration task. CD2 and the quote and length rows of `design.md` §2: "Dedup key". CD4: "Same vacancy on two sites", "Anonymous vacancies of one site". CD3: "Parallel site jobs make one vacancy". CD5, CD6: tasks and the doc.
- [x] 5. Tests — unit tests check the key; the database tests check the links and two parallel transactions. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql` (rule of change `261217-1318`, DB8). The up step fills the existing rows, so it works on a database with data.
- [x] 7. Writing rules — no banned word, active voice, present tense. The term "Dedup key" is in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1354` is the only folder with this ID.
- [x] 10. Diagrams — this change has no new diagram; the flowchart of `docs/scraper-architecture.md` §7 stays correct.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. The key goes to SQL as a parameter (SEC-03.1).
- [x] 12. Helpers — `collapseSpaces()` is used. The Kyiv date uses `Intl.DateTimeFormat` with `timeZone: 'Europe/Kyiv'`; no new shared helper, because the steps know the vacancy feature.
