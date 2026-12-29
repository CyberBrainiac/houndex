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
- [ ] At the archive (README §9): merge the deltas into `happymonday-adapter` and `dou-adapter`.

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
