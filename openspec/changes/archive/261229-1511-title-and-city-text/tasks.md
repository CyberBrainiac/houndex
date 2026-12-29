# Tasks — 261229-1511 Special characters in titles and wrong cities

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/src/scrape/sites/happymonday/happymonday.adapter.spec.ts` — "Plain text of Happy Monday".
- [x] `apps/back/src/scrape/sites/dou/dou.adapter.spec.ts` — "Places of a DOU title". Add the rows of `design.md` §2 to the table test of the titles.

Run `pnpm --filter back test happymonday dou`. Expected failure: the title has `&amp;`, and the cities have `Inc.`.

## 2. Code (step 5)

- [x] `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts` — `htmlToText()` for the texts (TC1).
- [x] `apps/back/src/scrape/sites/dou/dou-title.ts` — the place rule and the company name (TC2, TC3).
- [x] `docs/scraper-architecture.md` §4 — the escaped texts of Happy Monday and the place rule of DOU.
- [x] At the archive (README §9): merge the deltas into `happymonday-adapter` and `dou-adapter`.

## 3. Checks

```bash
pnpm --filter back test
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

Before the code, 10 unit tests failed for the expected reason. After the code, the 43 tests of the two adapters pass.

Run on 2026-12-29 in the cloud container (Node.js 26.15.1, pnpm 12.29.0, PostgreSQL 18), with all 6 changes `261229-1506` to `261229-1511`: 401 unit tests, 277 database tests and 59 e2e tests of the back app, 329 tests of the front app and 95 tests of `scripts/` pass. `pnpm lint`, `pnpm build` and `pnpm security:check` give 0 errors. On the real sites, 75 RSS items of DOU gave only real places, and no text of the 239 Happy Monday jobs had `&amp;`.
