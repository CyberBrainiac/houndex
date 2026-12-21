# Tasks — 261217-1344 Djinni adapter

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW fixtures in `apps/back/src/scrape/sites/djinni/fixtures/` (DJ9). Take the pages from real responses; keep 3 `JobPosting` items; replace the company names and texts; keep the field shapes. The shapes come from the search pages of 2026-12-21 (`node.js`: 15 items on a page, 5 pages; `electron`: 4 pages; `nestjs`: 3 items, no pagination; a search with no result): `monthsOfExperience` as a number with `.0`, `jobLocation` as one object or a list, `addressLocality` as a list of texts (often empty), `baseSalary` on 6 of 55 items, no `hiringOrganization` on 11 of 55 items, and the pagination `ul.pagination` with the next item last. The fixtures keep only the head with the JSON-LD script, short cards and the pagination.
- [x] NEW `packages/shared/src/utils/date.spec.ts` — "Kyiv local time", and the times next to the changes of the offset (29 March and 25 October 2026).
- [x] NEW `apps/back/src/scrape/sites/djinni/djinni.adapter.spec.ts` — "Search request of Djinni", "Result page of Djinni", "Card of Djinni", "Djinni pace". The cursor is a text (`'2'`), as the `Cursor` type of change `261217-1331`.

Run `pnpm --filter @repo/shared test date` and `pnpm --filter back test djinni`. Expected failure: the files do not exist. Result: both files fail with `Cannot find module` (`date.js`, `djinni.adapter.js`).

## 2. Code (step 5)

- [ ] NEW `packages/shared/src/utils/date.ts` — `parseKyivDateTime()` with a one-sentence JSDoc; it finds the offset of `Europe/Kyiv` with `Intl.DateTimeFormat`. Export it from `packages/shared/src/index.ts` (DJ6).
- [ ] `docs/general-utility.md` §4.3 — row of `parseKyivDateTime(text)` "(time zone, local time to UTC)".
- [ ] `apps/back/src/common/outbound/allowed-hosts.ts` — the host `djinni.co` with `maxConcurrent: 1`, `minIntervalMs: 3000` (DJ1, SEC-08.1).
- [ ] NEW `apps/back/src/scrape/sites/djinni/djinni.schema.ts` — `cardSchema` (DJ5).
- [ ] NEW `apps/back/src/scrape/sites/djinni/djinni.adapter.ts` — `listRequest()`, `parseList()` with cheerio, `toPosting()` (DJ2–DJ8).
- [ ] `apps/back/src/scrape/scrape.module.ts` — add `DjinniAdapter` to `SITE_ADAPTERS`.
- [ ] `docs/houndex-bot.md` — Djinni in the site list: the search pages, one request every 3 s or more.
- [ ] `docs/scraper-architecture.md` §4 — the search with `all_keywords`, the next page from `<link rel="next">`, the salary only from `baseSalary` (DJ7).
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

Not run yet.
