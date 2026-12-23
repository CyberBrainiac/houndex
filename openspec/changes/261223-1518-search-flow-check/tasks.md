# Tasks — 261223-1518 Check of the whole search flow

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/test/helpers/site-pages.ts` — `sitePages()`: a fake `SAFE_FETCH` with the fixtures and new dates (FL2).
- [ ] NEW `apps/back/test/search-flow.db-spec.ts` — "Vacancies of a new search request", "Fresh data with no new search" (FL1, FL3).

The test checks code that exists, so it can pass at once. Check that it can fail: change the queue name in `siteQueueName()` for one test run of the API only. The first scenario then fails. Undo the change.

## 2. Code (step 5)

- [ ] Fix each bug that the test finds, with a scenario in the delta of its capability.
- [ ] `README.md` "Running the Project" — NEW section "Check the search flow" with the steps and the table of `design.md` §3 (FL4).
- [ ] `docs/user-data-architecture.md` §4 — the diagram of `design.md` §2 (FL5).
- [ ] At the archive (README §9): make `openspec/specs/search-flow/spec.md`.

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

- [ ] Each site: the progress ends with `done`, and the feed has vacancies of the site.
- [ ] 3 vacancies of each site: the title, the company, the salary, the city and the link are the same as on the page of the site.
- [ ] The second save of the same keyword starts no run.
- [ ] `SCRAPER_SITES=dou`: the feed shows no progress for the other sites.
