# Tasks — 261217-1354 Cross-site deduplication

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/vacancy/dedup-key.spec.ts` — "Dedup key", and each row of `design.md` §2.
- [x] `apps/back/test/vacancy-ingest.db-spec.ts` — update "New posting"; add "Same vacancy on two sites", "Anonymous vacancies of one site", "Parallel site jobs make one vacancy" (two `PrismaClient` objects, `Promise.all`).

Run `pnpm --filter back test dedup-key` and `pnpm --filter back test:db vacancy-ingest`. Expected failure: `dedup-key.ts` and the column `dedup_key` do not exist.

## 2. Code (step 5)

- [x] `apps/back/prisma/schema.prisma` — `Vacancy.dedupKey` mapped to `dedup_key`, `varchar(520)`, with `@@index([dedupKey])` (CD1).
- [x] Run `pnpm --filter back db:migrate --create-only --name vacancy_dedup_key`. Edit `migration.sql`: add the column as null, fill `'legacy:' || id`, then set `NOT NULL`. Write `down.sql` (rule DB8 of change `261217-1318`) and check both on the test database.
- [x] NEW `apps/back/src/vacancy/dedup-key.ts` — `dedupKey(draft)` with the steps of `design.md` §2 (CD2).
- [x] `apps/back/src/vacancy/ingest.service.ts` — for a new posting: the lock, the candidate search and the link (CD3, CD4); the `debug` log line (CD6).
- [x] `openspec/README.md` §10 — the term "Dedup key" with `(NEW in change 261217-1354)`.
- [x] `docs/scraper-architecture.md` §7 — link the key rules to `dedup-key.ts`; the legal forms list.
- [x] At the archive (README §9): merge the delta into `openspec/specs/vacancy-ingest/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:db
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

## 4. Results

Run on 2026-12-21 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`):

| Command                         | Result                                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter back test`       | 33 files, 272 tests pass                                                                                                                          |
| `pnpm --filter back test:e2e`   | 11 files, 53 tests pass                                                                                                                           |
| `pnpm --filter back test:db`    | 8 files, 47 tests pass. With no advisory lock, "Two sites save the same vacancy at once" fails in 4 of 4 runs                                     |
| `pnpm test:scripts`             | 45 tests pass                                                                                                                                     |
| `pnpm helpers:check`            | 0 errors                                                                                                                                          |
| `pnpm lint`                     | 0 errors, 0 warnings                                                                                                                              |
| `pnpm build`                    | 3 tasks pass                                                                                                                                      |
| `pnpm security:check`           | 0 errors, 16 review hits: the same hits as before the change                                                                                      |
| `pnpm audit --audit-level high` | No high or critical issue. 3 `moderate` (`css-what`, change `261217-1338`) and 1 `low` (`minimatch` of `@nestjs/cli`): the same before the change |

Migration `20261221121149_vacancy_dedup_key`: `migration.sql` gives two existing rows `legacy:1` and `legacy:2`; `down.sql` and a new `db:deploy` pass on the test database; `prisma migrate diff` from the database to the schema is empty.
