# Tasks — 261223-0916 Vacancy status tables and API

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/test/user-vacancy.db-spec.ts` — all requirements of `user-vacancy`. Build the app with `createTestApp({ verifier })`.
- [ ] `apps/back/test/delete-site-data.db-spec.ts` — "Deletion of the data of a site".

Run `pnpm --filter back test:db user-vacancy delete-site-data`. Expected failure: the table `user_vacancy` does not exist.

## 2. Code (step 5)

- [ ] `apps/back/prisma/schema.prisma` — enum `UserVacancyStatus`, models `UserVacancy`, `UserVacancyEvent` (`design.md` §2) (VS1–VS4, VS7).
- [ ] Run `pnpm --filter back db:migrate --name user_vacancy`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [ ] NEW `packages/shared/src/vacancy-status.ts` (`design.md` §3). Export it from `packages/shared/src/index.ts`.
- [ ] NEW `apps/back/src/user-vacancy/vacancy-access.ts` — `vacancyAccessSql(userId)` with `Prisma.sql` (VS6, SEC-03.1).
- [ ] NEW `apps/back/src/user-vacancy/user-vacancy.service.ts` — `setStatus(userId, vacancyId, status)` in one transaction (VS4, VS5).
- [ ] NEW `apps/back/src/user-vacancy/dto/set-vacancy-status.dto.ts`, `user-vacancy.controller.ts`, `user-vacancy.module.ts`. Import the module in `app.module.ts`.
- [ ] `docs/scraper-architecture.md` §2 — the stop procedure of DOU also deletes the statuses. §5.3, §6.3 — a later change adds the closing check.
- [ ] `openspec/project.md` §3 — row `apps/back/src/user-vacancy/`.
- [ ] `openspec/README.md` §10 — the terms "Status event" and "Vacancy access" with `(NEW in change 261223-0916)`.
- [ ] `docs/user-data-architecture.md` — set the status of the tables to "built".
- [ ] At the archive (README §9): make `openspec/specs/user-vacancy/spec.md`, merge the delta into `dou-adapter`.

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
