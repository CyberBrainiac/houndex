# Tasks — 261217-1344 Djinni adapter

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW fixtures in `apps/back/src/scrape/sites/djinni/fixtures/` (DJ9). Take the pages from real responses; keep 3 `JobPosting` items; replace the company names and texts; keep the field shapes. The shapes come from the search pages of 2026-12-21 (`node.js`: 15 items on a page, 5 pages; `electron`: 4 pages; `nestjs`: 3 items, no pagination; a search with no result): `monthsOfExperience` as a number with `.0`, `jobLocation` as one object or a list, `addressLocality` as a list of texts (often empty), `baseSalary` on 6 of 55 items, no `hiringOrganization` on 11 of 55 items, and the pagination `ul.pagination` with the next item last. The fixtures keep only the head with the JSON-LD script, short cards and the pagination.
- [x] NEW `packages/shared/src/utils/date.spec.ts` — "Kyiv local time", and the times next to the changes of the offset (29 March and 25 October 2026).
- [x] NEW `apps/back/src/scrape/sites/djinni/djinni.adapter.spec.ts` — "Search request of Djinni", "Result page of Djinni", "Card of Djinni", "Djinni pace". The cursor is a text (`'2'`), as the `Cursor` type of change `261217-1331`.

Run `pnpm --filter @repo/shared test date` and `pnpm --filter back test djinni`. Expected failure: the files do not exist. Result: both files fail with `Cannot find module` (`date.js`, `djinni.adapter.js`).

## 2. Code (step 5)

- [x] NEW `packages/shared/src/utils/date.ts` — `parseKyivDateTime()` with a one-sentence JSDoc; it finds the offset of `Europe/Kyiv` with `Intl.DateTimeFormat`. Export it from `packages/shared/src/index.ts` (DJ6). The offset is checked a second time at the first guess, so a time next to a change of the offset is correct. Fractions after the milliseconds are cut. A date or time out of range (`2026-02-30`, `24:00`) gives `null`.
- [x] `docs/general-utility.md` §4.3 — row of `parseKyivDateTime(text)` "(time zone, local time to UTC)".
- [x] `apps/back/src/common/outbound/allowed-hosts.ts` — the host `djinni.co` with `maxConcurrent: 1`, `minIntervalMs: 3000` (DJ1, SEC-08.1).
- [x] NEW `apps/back/src/scrape/sites/djinni/djinni.schema.ts` — `cardSchema` (DJ5). `datePosted` must pass `parseKyivDateTime()`. `addressLocality` is a text, a list of texts or `null`, and `jobLocation` one place or a list (the real pages give lists).
- [x] NEW `apps/back/src/scrape/sites/djinni/djinni.adapter.ts` — `listRequest()`, `parseList()` with cheerio, `toPosting()` (DJ2–DJ8). The filter check is `refuseFilters()` of change `261217-1343`. The next page comes from the pagination links (DJ4, updated: the real page has no `<link rel="next">`). The empty marker is read in the text of `body`. A reversed salary range (`min` > `max`) gives `salary: null`, because the draft check would refuse the whole card. The cities have no repeat.
- [x] `apps/back/src/scrape/scrape.module.ts` — add `DjinniAdapter` to `SITE_ADAPTERS`. Each site now has an adapter: `worker-bootstrap.spec.ts` starts the worker with the default `SCRAPER_SITES` (all sites), and `.env.example` gives the default list again.
- [x] `docs/houndex-bot.md` — Djinni in the site list: the search pages, one request every 3 s or more.
- [x] `docs/scraper-architecture.md` §4 — the search with `all_keywords`, the next page from the pagination links, the salary only from `baseSalary` (DJ7). §13 — remove the open item about the Djinni salary level.
- [x] Run the adapter on the real pages of 2026-12-21 (a temporary test, not kept): `node.js` page 1 and 2, `electron` page 1 and 4 (the last), `nestjs` (one page) and a search with no result give 15, 15, 15, 7, 3 and 0 cards, the next cursors `2`, `3`, `2`, `null`, `null`, `null`, `empty: true` for the search with no result, and 0 bad cards. Run the engine, the adapter and the ingest together on the test database (a temporary test, not kept), with the fixtures: the site query `node.js` reads 2 pages (2 requests) and saves 4 new postings. The built worker with the default `SCRAPER_SITES` (all three sites) starts, and `SIGTERM` logs `Worker stopped`.
- [ ] At the archive (README §9): make `openspec/specs/djinni-adapter/spec.md`; merge "Kyiv local time" into `openspec/specs/shared-helpers/spec.md`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm --filter back test
```

```bash
pnpm helpers:check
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

| Command                           | Result                                                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @repo/shared test` | 8 files, 49 tests pass                                                                                                                            |
| `pnpm --filter back test`         | 32 files, 267 tests pass                                                                                                                          |
| `pnpm --filter back test:e2e`     | 11 files, 53 tests pass                                                                                                                           |
| `pnpm --filter back test:db`      | 8 files, 42 tests pass                                                                                                                            |
| `pnpm test:scripts`               | 45 tests pass                                                                                                                                     |
| `pnpm helpers:check`              | 0 errors                                                                                                                                          |
| `pnpm lint`                       | 0 errors, 0 warnings                                                                                                                              |
| `pnpm build`                      | 3 tasks pass                                                                                                                                      |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change                                                                                      |
| `pnpm audit --audit-level high`   | No high or critical issue. 3 `moderate` (`css-what`, change `261217-1338`) and 1 `low` (`minimatch` of `@nestjs/cli`): the same before the change |
