# Tasks — 261217-1338 Happy Monday adapter

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW fixtures in `apps/back/src/scrape/sites/happymonday/fixtures/` (HM8). Take the jobs from a real response of the feed; replace the company names and texts; keep the field shapes. The shapes come from the feed of 2026-12-21 (271 jobs in the group `it`) and its page for developers: numbers for `id`, objects `{ id, name, slug }` for cities and categories, times with the offset `+00:00`, and also `status`, `post_status`, `is_anonymous`, `job_type`, `expires_at`.
- [x] NEW `apps/back/src/common/html.spec.ts` — "HTML to plain text".
- [x] NEW `apps/back/src/scrape/sites/happymonday/happymonday.adapter.spec.ts` — "Feed request of Happy Monday", "Feed page of Happy Monday", "Card of Happy Monday", "Happy Monday pace". Set the time with `vi.setSystemTime()`.

Run `pnpm --filter back test html happymonday`. Expected failure: `html.ts` and `happymonday.adapter.ts` do not exist. Result: both files fail with `Cannot find module`.

## 2. Code (step 5)

- [x] `apps/back/package.json` — add `cheerio` `1.2.0` (exact version). Run `pnpm install`. `pnpm audit` shows 3 `moderate` issues of `css-what` 6.2.2 (through `css-select`): they affect only a CSS selector from outside, and the code uses fixed selectors. `pnpm audit --audit-level high` (SEC-06.6) passes. The fixed `css-what` 8.1.0 is a new major version, so no override.
- [x] NEW `apps/back/src/common/html.ts` — `htmlToText(html)` with a one-sentence JSDoc (HM6). It imports `cheerio/slim` (htmlparser2): the main entry also loads `fromURL()` and its HTTP client, and each outbound request goes through `safeFetch()`. The white space of the source becomes one space, so a line break in the HTML source is not a line. Also `section`, `article`, `blockquote`, `pre`, `dt` and `dd` end a line, and a space follows `td` and `th`, so no two words join.
- [x] `docs/general-utility.md` §4.1 — row of `htmlToText(html)` "(strip tags, plain text)".
- [x] `apps/back/src/common/outbound/allowed-hosts.ts` — the host `happymonday.ua` with `maxConcurrent: 1`, `minIntervalMs: 2500` (HM1, SEC-08.1).
- [x] NEW `apps/back/src/scrape/sites/happymonday/happymonday.schema.ts` — the page schema and `cardSchema` (HM3, HM4). `company` and `salary` can also be `null`, and `salary.min` and `salary.max` can be `null`: the feed of an anonymous vacancy must not make a bad card.
- [x] NEW `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts` — `feedRequest()`, `parseList()`, `toPosting()` (HM2, HM3, HM5). The 14 days are `FRESH_DAYS` of `stop-rules.ts`. An amount with a decimal part is rounded; a reversed range (`min` > `max`) gives `salary: null`, because the draft check would refuse the whole card. Empty city and category names are left out.
- [x] `apps/back/src/scrape/scrape.module.ts` — add `HappyMondayAdapter` to `SITE_ADAPTERS`. `worker-bootstrap.spec.ts` starts the worker with `SCRAPER_SITES=happymonday`; `.env.example` tells to enable only `happymonday` until the DOU and Djinni adapters exist.
- [x] `docs/houndex-bot.md` — Happy Monday in the site list: the official feed, one request every 2.5 s or more.
- [x] `docs/scraper-architecture.md` §4 — the feed request uses the group `it`; each run reads the changes since the last run.
- [x] Run the engine, the adapter and the ingest together on the test database (a temporary test, not kept), with the fixtures as the feed: `prepare()` reads 2 pages (2 requests, 5 new postings); the site queries `c++`, `automation` and `it` find 1, 1 and 2 postings (the categories `Інші / IT / …` have `it` as a word). A second `prepare()` gives 5 found and 0 new. The built worker with `SCRAPER_SITES=happymonday` starts, and `SIGTERM` logs `Worker stopped`.
- [x] At the archive (README §9): make `openspec/specs/happymonday-adapter/spec.md` and `openspec/specs/back-helpers/spec.md`.

## 3. Checks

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

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter back test`         | 30 files, 233 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 53 tests pass                                      |
| `pnpm --filter back test:db`      | 7 files, 40 tests pass                                       |
| `pnpm --filter @repo/shared test` | 19 tests pass                                                |
| `pnpm test:scripts`               | 45 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |
| `pnpm audit --audit-level high`   | No high or critical issue                                    |
