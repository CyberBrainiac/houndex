# Tasks — 261223-1517 Saved scraper pages

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/scrape/saved-pages.service.spec.ts` — "Files of the saved pages". Write to a temporary folder.
- [x] `apps/back/src/scrape/engine/scrape-engine.spec.ts` — "Saved pages of a run", with a fake `SavedPagesService`.
- [x] `apps/back/src/common/config/env.spec.ts` — "Saved pages variable".

Run the tests. Expected failure: `saved-pages.service.ts` does not exist, and `parseEnv()` does not know the variable.

## 2. Code (step 5)

- [x] `apps/back/src/common/config/env.ts` — `SCRAPER_SAVE_PAGES` with a fixed message (PF1).
- [x] NEW `apps/back/src/scrape/saved-pages.service.ts` — `SavedPagesService.save()` (PF1–PF4, PF6, PF7).
- [x] `apps/back/src/scrape/engine/scrape-engine.ts` — the `fetch` function of the session (PF5).
- [x] `apps/back/src/scrape/scrape.module.ts` — the provider.
- [x] `apps/back/.env.example` — `# SCRAPER_SAVE_PAGES=true` with a comment.
- [x] `turbo.json` — `SCRAPER_SAVE_PAGES` in `passThroughEnv` of the task `dev`.
- [x] `.gitignore`, `.dockerignore` — `apps/back/scraped-pages/` (PF2).
- [x] `docs/scraper-architecture.md` §8.2 — the saved pages next to the snapshots.
- [x] `docs/security.md` §10 — the saved pages can have HR contacts: development only, not in Git (SEC-10.6).
- [x] `openspec/project.md` §3 (folder), §8 (variable).
- [x] `openspec/README.md` §10 — the term "Saved page" with `(NEW in change 261223-1517)`.
- [x] At the archive (README §9): merge the deltas into `scrape-engine` and `back-config`.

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

Check by hand:

1. Set `SCRAPER_SAVE_PAGES=true` in `apps/back/.env`, start the worker, and save a search request with a new keyword.
2. Open the files of the newest run of each site in the browser. The vacancies of the page are in the feed.
3. Run `git status`. It does not show the files.

## 4. Results

- Tests before the code: 5 of 51 tests failed, and `saved-pages.service.spec.ts` did not load. `SavedPagesService` did not exist, and `parseEnv()` ignored the variable.
- After the code: back app 342 unit, 59 end-to-end and 209 database tests pass. The builds and all checks pass.
- The files of the run folder give the next number, so the service has no counter in memory. The requests of one run go one after another.
- Check with the real DOU and Djinni: 4 runs made 4 pages and 4 lists. The saved pages have 4 and 3 vacancies for `NestJS`, and `vacancy_posting` has the same 7 rows. The Djinni page for `Svelte` shows `No jobs`. `git status` does not show the files, and the watch mode of the worker does not start again.
