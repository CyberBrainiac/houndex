# Tasks — 261217-1331 Scrape engine and adapter contract

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/scrape/engine/test-adapter.ts` and NEW JSON fixtures in `apps/back/src/scrape/engine/fixtures/` — `TestAdapter` in `search` mode, a `feed` variant and an optional `detail`.
- [x] NEW `apps/back/src/scrape/engine/adapter-registry.spec.ts` — "Adapter registry check".
- [x] NEW `apps/back/src/scrape/engine/scrape-engine.spec.ts` — "Bot identity", "Page loop", "Stop rules", "Card check", "Vacancy pages", "Block ends the site", "Stop between pages", "Feed mode". Set the date with `vi.setSystemTime()`.
- [x] NEW `apps/back/test/scrape-engine.db-spec.ts` — "Feed mode" (scenario "Prepare reads the feed since the last run") with the real `RunLogService`: `since` comes from the last `done` run of the site.
- [x] `apps/back/src/worker-bootstrap.spec.ts` — `SCRAPER_SITES` is empty: no site has an adapter yet, and the start check refuses an enabled site with no adapter (EN3).

Run `pnpm --filter back test adapter-registry scrape-engine` and `pnpm --filter back test:db scrape-engine`. Expected failure: the engine files do not exist.

Result (2026-12-21): the 3 files fail for the expected reason: `Cannot find module` for `adapter-registry.js`. The 3 tests of `worker-bootstrap.spec.ts` pass.

## 2. Code (step 5)

- [x] NEW `apps/back/src/scrape/engine/site-adapter.ts` — `SiteAdapter<Card>`, `RequestSpec`, `ListPage`, `DetailFields` (EN1, `design.md` §2).
- [x] NEW `apps/back/src/scrape/engine/posting-draft.ts` — `PostingDraft` and `postingDraftSchema(host)` with the limits of `design.md` §4; the `url` check takes the adapter host and refuses a user name or a password in the URL (EN2). The engine also refuses a draft of another site.
- [x] NEW `apps/back/src/scrape/engine/adapter-registry.ts` — `SITE_ADAPTERS`, `AdapterRegistry` with the check in `onModuleInit()` (EN3): it runs before the queue starts the job handlers in `onApplicationBootstrap()`. The host check compares the whole `AllowedHost` of the adapter (host and limits) with `ALLOWED_HOSTS`.
- [x] NEW `apps/back/src/scrape/engine/bot-identity.ts` — the `User-Agent` value from `APP_VERSION` (EN4).
- [x] NEW `apps/back/src/scrape/engine/stop-rules.ts` — the rules of EN7; the threshold of 14 days as one exported constant `FRESH_DAYS`. A page with no card that is not promoted also stops (no date to go on). The loop guard is in the page loop of the engine.
- [x] NEW `apps/back/src/scrape/engine/vacancy-sink.ts` and `noop-vacancy-sink.ts` — `VACANCY_SINK`, `NoopVacancySink` (EN12).
- [x] NEW `apps/back/src/scrape/engine/scrape-engine.ts` — `ScrapeEngine` with `startRun()`, `prepare()` and `run()` (EN5–EN11, EN13, EN14). Only a feed session has `prepare()`. The engine gets `safeFetch()` through NEW token `SAFE_FETCH` (`scrape-fetcher.ts`), so a test gives a fake. NEW `RunLogService.lastDoneStartedAt(site)` gives the start of the last `done` run for `since` (EN11). A snapshot write that fails is logged and does not hide the error.
- [x] `apps/back/src/scrape/scrape.module.ts` — bind `SITE_QUERY_RUNNER` to `ScrapeEngine` in place of `NoopSiteQueryRunner` (file deleted), and provide `SITE_ADAPTERS` (the array `siteAdapters`, empty until the adapter changes), `AdapterRegistry`, `VACANCY_SINK`, `SAFE_FETCH`. `worker.module.ts` needs no change: `ScrapeModule` is in `handlerModules`. `tsconfig.build.json` skips `test-adapter.ts`. `.env.example`: an enabled site needs an adapter.
- [x] NEW `docs/houndex-bot.md` — what the bot reads (only public vacancy lists, feeds and vacancy pages), the sites, the pace (one request at a time, a pause between requests, slower after `429`), no login and no cookies, and how to ask to stop: an issue in https://github.com/CyberBrainiac/houndex/issues. Link it from README "Docs" (EN4).
- [x] `openspec/project.md` §4 — row "Site adapter": a class that implements `SiteAdapter`, its fixtures, its host in `ALLOWED_HOSTS`, its entry in `SITE_ADAPTERS`. Also §3: the row of `apps/back/src/scrape/`.
- [x] `openspec/README.md` §10 — the terms "Site adapter", "Posting draft", "Stop rule", "Vacancy page", "Feed mode" with `(NEW in change 261217-1331)`.
- [x] `docs/scraper-architecture.md` §10 — link the adapter contract to `site-adapter.ts`.
- [ ] At the archive (README §9): make `openspec/specs/scrape-engine/spec.md`.
- [x] Run the job and the engine together on the test database (a temporary test, not kept): a dou cycle run with `TestAdapter` and 2 site queries, the first with 2 pages, the second blocked with `403`. Result: site query 1 `done` (2 pages, 2 requests, 3 found); the run `blocked` with `error_kind` `block`, 2 pages and 3 requests; one snapshot of the cycle with no `set-cookie`. The built worker with the default `SCRAPER_SITES` stops at the start with `The site djinni has 0 adapters`; with `SCRAPER_SITES=` it runs, and `SIGTERM` logs `Worker stopped`.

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

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter back test`         | 27 files, 218 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 53 tests pass                                      |
| `pnpm --filter back test:db`      | 6 files, 27 tests pass                                       |
| `pnpm --filter @repo/shared test` | 19 tests pass                                                |
| `pnpm test:scripts`               | 45 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |
