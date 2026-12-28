# Tasks — 261217-1330 Scrape response classes, retries and snapshots

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/scrape/errors/classify-response.spec.ts` — "Block response", "Status classes", "Content type check".
- [x] NEW `apps/back/src/scrape/errors/to-scrape-error.spec.ts` — "Errors of the request".
- [x] NEW `apps/back/src/scrape/scrape-fetcher.spec.ts` — "Request retries", "Retry budget", "Pace after an overload".
- [x] NEW `apps/back/test/snapshot.db-spec.ts` — "Snapshot of a bad response".

Run `pnpm --filter back test classify-response to-scrape-error scrape-fetcher` and `pnpm --filter back test:db snapshot`. Expected failure: the files do not exist.

The helper `res()` of the tests is in NEW `apps/back/src/scrape/test-utils.ts` (the build skips it).

Result (2026-12-21): the 4 files fail for the expected reason: `Cannot find module` for `classify-response.js`, `scrape.error.js`, `scrape-fetcher.js` and `snapshot.service.js`.

## 2. Code (step 5)

- [x] NEW `apps/back/src/scrape/errors/scrape.error.ts` — `ScrapeError`, `ScrapeErrorKind`, `retryAfterMs` (SE1).
- [x] NEW `apps/back/src/scrape/errors/classify-response.ts` — the checks of `design.md` §3 in this order; read at most 16 KB of the body for row 1 (SE2). Use `parseRetryAfter()` of `@repo/shared`.
- [x] NEW `apps/back/src/scrape/errors/to-scrape-error.ts` — the table of `design.md` §4 (SE3).
- [x] NEW `apps/back/src/scrape/scrape-fetcher.ts` — `ScrapeFetcher` with the retries, the budget and the pace; a jitter function that a test can replace (SE4–SE6). Use `wait(ms, signal)`. The ignore comment of SEC-07.4 marks the `Math.random()` of the jitter.
- [x] `apps/back/prisma/schema.prisma` — model `ScrapeSnapshot` (`design.md` §5). Run `pnpm --filter back db:migrate --name scrape_snapshot`. Add the two partial unique indexes by hand in `migration.sql`. Write and check `down.sql`. Folder `20261221072736_scrape_snapshot`: `ON CONFLICT DO NOTHING` with no target also covers the partial indexes. A next `db:migrate` keeps the indexes (an empty migration). `down.sql` removed the table and the migration row; `db:deploy` applied it again.
- [x] NEW `apps/back/src/scrape/snapshot.service.ts` — `save()` with `node:zlib` `gzipSync`, `ON CONFLICT DO NOTHING` (`createManyAndReturn` with `skipDuplicates`) and a read of the existing ID (SE7).
- [x] `apps/back/src/scrape/scrape.module.ts` — provide `SnapshotService`.
- [x] `openspec/README.md` §10 — the terms "Scrape error", "Block", "Retry budget", "Pace", "Snapshot" with `(NEW in change 261217-1330)`.
- [x] `docs/scraper-architecture.md` §8 — the kinds of `design.md` §2 and the order of `design.md` §3.
- [x] At the archive (README §9): make `openspec/specs/scrape-errors/spec.md`.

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

| Command                       | Result                                                       |
| ----------------------------- | ------------------------------------------------------------ |
| `pnpm --filter back test`     | 25 files, 198 tests pass                                     |
| `pnpm --filter back test:e2e` | 11 files, 53 tests pass                                      |
| `pnpm --filter back test:db`  | 5 files, 26 tests pass                                       |
| `pnpm test:scripts`           | 45 tests pass                                                |
| `pnpm helpers:check`          | 0 errors                                                     |
| `pnpm lint`                   | 0 errors, 0 warnings                                         |
| `pnpm build`                  | 3 tasks pass                                                 |
| `pnpm security:check`         | 0 errors, 16 review hits: the same hits as before the change |
