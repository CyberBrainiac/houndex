# Tasks — 261217-1343 DOU adapter

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW fixtures in `apps/back/src/scrape/sites/dou/fixtures/` (DO12). Take the items from a real RSS response; replace the company names and texts; keep the title form. The form comes from the RSS of 2026-12-07 for `node.js`: the channel title `Вакансії за запитом «node.js» на DOU.ua`, the link with `?utm_source=jobsrss`, `pubDate` with `+0200`, a `guid` that is the link with another query string, and the description as HTML with escaped characters (the RSS of Django).
- [x] NEW `packages/shared/src/utils/salary.spec.ts` — "Salary text", and each row of `design.md` §4.
- [x] NEW `apps/back/src/scrape/sites/dou/dou.adapter.spec.ts` — "Search request of DOU", "RSS page of DOU", "Card of DOU", "DOU pace", and each row of `design.md` §3.
- [x] NEW `apps/back/test/delete-site-data.db-spec.ts` — "Deletion of the data of a site". The test calls `deleteSiteCommand(args, prisma)`, the function of the command, and checks its exit code.

Run `pnpm --filter @repo/shared test salary`, `pnpm --filter back test dou` and `pnpm --filter back test:db delete-site-data`. Expected failure: the files do not exist. Result: the three files fail with `Cannot find module` (`salary.js`, `dou.adapter.js`, `delete-site-data.js`).

## 2. Code (step 5)

- [ ] NEW `packages/shared/src/utils/salary.ts` — `parseSalaryText()` with a one-sentence JSDoc. Export it from `packages/shared/src/index.ts` (DO8).
- [ ] `docs/general-utility.md` §4.2 — row of `parseSalaryText(text)` "(salary range, currency)".
- [ ] `apps/back/src/common/outbound/allowed-hosts.ts` — the host `jobs.dou.ua` with `maxConcurrent: 1`, `minIntervalMs: 3000` (DO1, SEC-08.1).
- [ ] NEW `apps/back/src/scrape/sites/dou/dou.schema.ts` — `cardSchema` (DO5).
- [ ] NEW `apps/back/src/scrape/sites/dou/dou-title.ts` — the title parse (DO7).
- [ ] NEW `apps/back/src/scrape/sites/dou/dou.adapter.ts` — `listRequest()`, `parseList()`, `toPosting()` (DO2–DO6).
- [ ] `apps/back/src/scrape/scrape.module.ts` — add `DouAdapter` to `SITE_ADAPTERS`.
- [ ] NEW `apps/back/src/vacancy/delete-site-data.ts` and `delete-site-data.cli.ts` — `deleteSiteData()` and the command; the command logs the counts and ends with the exit code 1 for a value that is not a site (DO11).
- [ ] `docs/houndex-bot.md` — DOU in the site list: the public RSS search, one request every 3 s or more.
- [ ] `docs/scraper-architecture.md` §2 — the stop procedure of DO11. §4 — the RSS search with `search=`. §12 — the RSS limit of DO10. §13 — remove the open item about the DOU keyword.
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

Not run yet.
