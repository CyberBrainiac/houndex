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

- [ ] NEW `apps/back/src/scrape/engine/site-adapter.ts` — `SiteAdapter<Card>`, `RequestSpec`, `ListPage`, `DetailFields` (EN1, `design.md` §2).
- [ ] NEW `apps/back/src/scrape/engine/posting-draft.ts` — `PostingDraft` and `postingDraftSchema` with the limits of `design.md` §4; the `url` check takes the adapter host (EN2).
- [ ] NEW `apps/back/src/scrape/engine/adapter-registry.ts` — `SITE_ADAPTERS`, `AdapterRegistry` with the check in `onApplicationBootstrap()` (EN3).
- [ ] NEW `apps/back/src/scrape/engine/bot-identity.ts` — the `User-Agent` value from `APP_VERSION` (EN4).
- [ ] NEW `apps/back/src/scrape/engine/stop-rules.ts` — the rules of EN7; the threshold of 14 days as one exported constant.
- [ ] NEW `apps/back/src/scrape/engine/vacancy-sink.ts` and `noop-vacancy-sink.ts` — `VACANCY_SINK`, `NoopVacancySink` (EN12).
- [ ] NEW `apps/back/src/scrape/engine/scrape-engine.ts` — `ScrapeEngine` with `startRun()`, `prepare()` and `run()` (EN5–EN11, EN13, EN14).
- [ ] `apps/back/src/scrape/scrape.module.ts` — bind `SITE_QUERY_RUNNER` to `ScrapeEngine` in place of `NoopSiteQueryRunner`, and provide `SITE_ADAPTERS` (an empty array until the adapter changes), `AdapterRegistry`, `VACANCY_SINK`.
- [ ] NEW `docs/houndex-bot.md` — what the bot reads (only public vacancy lists, feeds and vacancy pages), the sites, the pace (one request at a time, a pause between requests, slower after `429`), no login and no cookies, and how to ask to stop: an issue in https://github.com/CyberBrainiac/houndex/issues. Link it from README "Docs" (EN4).
- [ ] `openspec/project.md` §4 — row "Site adapter": a class that implements `SiteAdapter`, its fixtures, its host in `ALLOWED_HOSTS`, its entry in `SITE_ADAPTERS`.
- [ ] `openspec/README.md` §10 — the terms "Site adapter", "Posting draft", "Stop rule", "Vacancy page", "Feed mode" with `(NEW in change 261217-1331)`.
- [ ] `docs/scraper-architecture.md` §10 — link the adapter contract to `site-adapter.ts`.
- [ ] At the archive (README §9): make `openspec/specs/scrape-engine/spec.md`.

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

Not run yet.
