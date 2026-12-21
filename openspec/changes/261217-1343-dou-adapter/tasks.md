# Tasks — 261217-1343 DOU adapter

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW fixtures in `apps/back/src/scrape/sites/dou/fixtures/` (DO12). Take the items from a real RSS response; replace the company names and texts; keep the title form. The form comes from the RSS of 2026-12-07 for `node.js`: the channel title `Вакансії за запитом «node.js» на DOU.ua`, the link with `?utm_source=jobsrss`, `pubDate` with `+0200`, a `guid` that is the link with another query string, and the description as HTML with escaped characters (the RSS of Django).
- [x] NEW `packages/shared/src/utils/salary.spec.ts` — "Salary text", and each row of `design.md` §4.
- [x] NEW `apps/back/src/scrape/sites/dou/dou.adapter.spec.ts` — "Search request of DOU", "RSS page of DOU", "Card of DOU", "DOU pace", and each row of `design.md` §3.
- [x] NEW `apps/back/test/delete-site-data.db-spec.ts` — "Deletion of the data of a site". The test calls `deleteSiteCommand(args, prisma)`, the function of the command, and checks its exit code.

Run `pnpm --filter @repo/shared test salary`, `pnpm --filter back test dou` and `pnpm --filter back test:db delete-site-data`. Expected failure: the files do not exist. Result: the three files fail with `Cannot find module` (`salary.js`, `dou.adapter.js`, `delete-site-data.js`).

## 2. Code (step 5)

- [x] NEW `packages/shared/src/utils/salary.ts` — `parseSalaryText()` with a one-sentence JSDoc. Export it from `packages/shared/src/index.ts` (DO8). Also the types `SalaryText` and `SalaryCurrency`. Each kind of space (also a no-break space) counts as a space; a dash can be `-`, `–`, `—` or `−`; an amount that is not a safe whole number gives `null`.
- [x] `docs/general-utility.md` §4.2 — row of `parseSalaryText(text)` "(salary range, currency)".
- [x] `apps/back/src/common/outbound/allowed-hosts.ts` — the host `jobs.dou.ua` with `maxConcurrent: 1`, `minIntervalMs: 3000` (DO1, SEC-08.1).
- [x] NEW `apps/back/src/scrape/sites/dou/dou.schema.ts` — `cardSchema` (DO5). The schema trims `title`, `link` and `pubDate`; `VACANCY_LINK` also gives the vacancy number to `toPosting()`.
- [x] NEW `apps/back/src/scrape/sites/dou/dou-title.ts` — the title parse (DO7). Only the first salary part counts; a second one is not a city either. An empty company gives `null`.
- [x] NEW `apps/back/src/scrape/sites/dou/dou.adapter.ts` — `listRequest()`, `parseList()`, `toPosting()` (DO2–DO6). `parseList()` loads the body with `cheerio/slim` in XML mode: in HTML mode `<link>` is an empty element and loses its text. The parse reads an escaped description and a CDATA description the same way. The keyword goes through `URLSearchParams`, so a space is `+` (scenario "Keyword with special characters is encoded").
- [x] NEW `apps/back/src/scrape/sites/site-filters.ts` — `refuseFilters(site, siteQuery)` (DO3), so the DOU and the Djinni adapters (change `261217-1344`, DJ3) refuse a filter with the same code and message.
- [x] `apps/back/src/scrape/scrape.module.ts` — add `DouAdapter` to `SITE_ADAPTERS`. `worker-bootstrap.spec.ts` starts the worker with `SCRAPER_SITES=happymonday,dou`; `.env.example` tells to enable only `happymonday` and `dou` until the Djinni adapter exists.
- [x] NEW `apps/back/src/vacancy/delete-site-data.ts` and `delete-site-data.cli.ts` — `deleteSiteData()` and the command; the command logs the counts and ends with the exit code 1 for a value that is not a site (DO11). The deletion also deletes the snapshots of the site: they hold pages of the site (`design.md` DO11 and the requirement are updated). The vacancy IDs go to SQL as one array parameter (`= ANY(...)`), so many IDs do not reach the parameter limit; the transaction can take 120 s. `deleteSiteCommand(args, prisma)` holds the logic of the command, so the database test can call it; the error log gives the usage, not the argument. `delete-site-data.cli.ts` only runs it, the same as `seed.ts`.
- [x] `docs/houndex-bot.md` — DOU in the site list: the public RSS search, one request every 3 s or more.
- [x] `docs/scraper-architecture.md` §2 — the stop procedure of DO11. §4 — the RSS search with `search=`. §12 — the RSS limit of DO10. §13 — remove the open item about the DOU keyword. §4 also gives the `externalId` as the vacancy number (DO6), not the link.
- [x] Run the engine, the adapter and the ingest together on the test database (a temporary test, not kept), with the fixtures as the RSS: the site query `node.js` reads 1 page (1 request) and saves 3 new postings with the fields of `design.md` §2 and §3; a second run gives 3 found and 0 new; a `403` with `challenge.html` gives the outcome `blocked` and saves 1 snapshot. The built command `node dist/vacancy/delete-site-data.cli.js work` ends with the exit code 1; with `dou`, it logs the counts and ends with 0.
- [ ] At the archive (README §9): make `openspec/specs/dou-adapter/spec.md`; merge "Salary text" into `openspec/specs/shared-helpers/spec.md`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:db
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
| `pnpm --filter @repo/shared test` | 7 files, 38 tests pass                                                                                                                            |
| `pnpm --filter back test`         | 31 files, 248 tests pass                                                                                                                          |
| `pnpm --filter back test:e2e`     | 11 files, 53 tests pass                                                                                                                           |
| `pnpm --filter back test:db`      | 8 files, 42 tests pass                                                                                                                            |
| `pnpm test:scripts`               | 45 tests pass                                                                                                                                     |
| `pnpm helpers:check`              | 0 errors                                                                                                                                          |
| `pnpm lint`                       | 0 errors, 0 warnings                                                                                                                              |
| `pnpm build`                      | 3 tasks pass                                                                                                                                      |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change                                                                                      |
| `pnpm audit --audit-level high`   | No high or critical issue. 3 `moderate` (`css-what`, change `261217-1338`) and 1 `low` (`minimatch` of `@nestjs/cli`): the same before the change |
