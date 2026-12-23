# Tasks — 261223-0917 Vacancy feed API

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/vacancy-feed/vacancy-view.spec.ts` — "Main posting of a vacancy".
- [ ] NEW `apps/back/test/vacancy-feed.db-spec.ts` — the other requirements. Build the app with `createTestApp({ verifier })`. Set the time with `vi.setSystemTime()`.
- [ ] `apps/back/test/input-validation.e2e-spec.ts` — "Page size".

Run `pnpm --filter back test vacancy-view` and `pnpm --filter back test:db vacancy-feed`. Run `pnpm --filter back test:e2e input-validation`. Expected failure: the files of `apps/back/src/vacancy-feed/` do not exist, and a large `skip` gives `200`.

## 2. Code (step 5)

- [ ] NEW `packages/shared/src/vacancy.ts` — the types of `design.md` §2 (VA9). Export them from `packages/shared/src/index.ts`.
- [ ] `apps/back/src/common/dto/page-query.dto.ts` — the maximum of `skip` (VA5).
- [ ] `apps/back/src/site-query/site-query.service.ts` — rename `clean()` to `normalizeText()` and export it (VA4).
- [ ] `apps/back/src/user-vacancy/vacancy-access.ts` — `foundByJoinSql()` and `checkVacancyAccess()` with the `404`. `user-vacancy.service.ts` uses it too (VA7).
- [ ] NEW `apps/back/src/vacancy-feed/dto/feed-query.dto.ts` — extends `PageQueryDto` (VA4).
- [ ] NEW `apps/back/src/vacancy-feed/feed-sql.ts` — the query of `design.md` §3 with `Prisma.sql`, `freshPostingSql()` and `monthlySalaryUsdSql()` (VA1–VA5).
- [ ] NEW `apps/back/src/vacancy-feed/vacancy-view.ts` — `sortPostings()`, `toVacancy()`, `toVacancyDetails()` (VA6, VA9).
- [ ] NEW `apps/back/src/vacancy-feed/vacancy-feed.service.ts` — `list()`, `get()`, `applications()` (VA5, VA7, VA8).
- [ ] NEW `apps/back/src/vacancy-feed/vacancy-feed.controller.ts`, `vacancy-feed.module.ts`. Import the module in `app.module.ts`.
- [ ] `docs/scraper-architecture.md` §6.3 — link the feed query.
- [ ] `openspec/project.md` §1 — the features that exist. §3 — row `apps/back/src/vacancy-feed/`. §4 — the maximum of `skip`.
- [ ] `openspec/README.md` §10 — the term "Main posting" with `(NEW in change 261223-0917)`.
- [ ] `docs/user-data-architecture.md` — set the status of the endpoints to "built".
- [ ] At the archive (README §9): make `openspec/specs/vacancy-feed/spec.md`, merge the delta into `input-validation`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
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
