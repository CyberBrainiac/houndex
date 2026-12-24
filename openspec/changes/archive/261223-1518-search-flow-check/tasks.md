# Tasks — 261223-1518 Check of the whole search flow

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/helpers/site-pages.ts` — `sitePages()`: a fake `SAFE_FETCH` with the fixtures and new dates (FL2).
- [x] NEW `apps/back/test/search-flow.db-spec.ts` — "Vacancies of a new search request", "Fresh data with no new search" (FL1, FL3).

The test checks code that exists, so it can pass at once. Check that it can fail: change the queue name in `siteQueueName()` for one test run of the API only. The first scenario then fails. Undo the change.

## 2. Code (step 5)

- [x] Fix each bug that the test finds, with a scenario in the delta of its capability.
- [x] `README.md` "Running the Project" — NEW section "Check the search flow" with the steps and the table of `design.md` §3 (FL4).
- [x] `docs/user-data-architecture.md` §4 — the diagram of `design.md` §2 (FL5).
- [x] At the archive (README §9): make `openspec/specs/search-flow/spec.md`.

## 3. Checks

```bash
pnpm --filter back test:db search-flow
```

```bash
pnpm lint
```

```bash
pnpm build
```

Check by hand on the PC of the developer, with the 3 real sites and the steps of the README:

- [x] DOU and Djinni: the progress ends with `done`, and the feed has vacancies of the site.
- [x] DOU and Djinni, 3 vacancies of each: the title, the company, the salary, the city and the link are the same as on the page of the site.
- [ ] Happy Monday: the same 2 checks. The network of the cloud environment does not allow `happymonday.ua`, so this check needs the PC of the developer.
- [x] The second save of the same keyword starts no run.
- [x] `SCRAPER_SITES=dou`: the feed shows no progress for the other sites.

## 4. Results

- The test passed at once: it found no bug in the app code. With a wrong queue name in the API, all 6 scenarios failed. It also passes on a new database with only the migrations.
- All 215 database tests pass. Lint, build and the security check pass.
- `sitePages()` answers both pages of a Djinni search with the same fixture, so a Djinni search has 2 requests.
- Check of the README steps with the real DOU and Djinni in Chromium: the progress ended after 4 seconds, and the feed had 3 vacancies for `nestjs`. The second save started no run. `SCRAPER_SITES=dou` showed no Djinni. The 7 rows of `vacancy_posting` had the same title, company, salary, cities and date as the saved pages. 4 of them were older than 14 days, so the feed did not show them.
- The problem table was checked with a stopped worker and with two different tokens.
