# Tasks — 261223-0912 Site filter catalog

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/site-filter/site-filter-rules.spec.ts` — "Rules of a catalog".
- [x] NEW `apps/back/test/site-filter.db-spec.ts` — the other requirements. Build the app with `createTestApp({ verifier })`.

Run `pnpm --filter back test site-filter` and `pnpm --filter back test:db site-filter`. Expected failure: the files of `apps/back/src/site-filter/` do not exist.

## 2. Code (step 5)

- [x] `apps/back/prisma/schema.prisma` — model `SiteFilterCatalog` (`design.md` §2) (SF1).
- [x] Run `pnpm --filter back db:migrate --name site_filter_catalog`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [x] NEW `packages/shared/src/site-filter.ts` — the types of `design.md` §6. Export them from `packages/shared/src/index.ts`.
- [x] NEW `apps/back/src/common/dto/plain-text.decorator.ts` — `IsPlainText(min, max)` for a text with no control character (SF4).
- [x] NEW `apps/back/src/site-filter/site-filter.types.ts` — `CatalogFilter`, `CatalogOption` (`design.md` §3) (SF3).
- [x] NEW `apps/back/src/site-filter/dto/create-site-filter-catalog.dto.ts` — nested classes with `@ValidateNested({ each: true })` and `@Type()` (rules 1–5) (SF4). NEW `dto/site-param.dto.ts` — `site` with `@IsIn(SITE_IDS)`.
- [x] NEW `apps/back/src/site-filter/site-filter-rules.ts` — `checkCatalogRules()` (rules 6–10) (SF5, SF6).
- [x] NEW `apps/back/src/site-filter/site-filter.service.ts` — `active(site)`, `listActive()`, `listVersions()`, `createVersion()`, `readCatalog()` (SF2–SF9).
- [x] NEW `apps/back/src/site-filter/site-filter.controller.ts` — the 3 routes, `@Roles('admin')` on the admin routes (SF7–SF9).
- [x] NEW `apps/back/src/site-filter/site-filter.module.ts` — exports `SiteFilterService`. Import it in `app.module.ts`.
- [x] NEW `apps/back/src/site-filter/site-filter.seed.ts` — `seedSiteFilterCatalogs()` with `design.md` §5. Call it in `apps/back/src/seed.ts` (SF10).
- [x] Before the seed, compare §5 with the search pages of Djinni and DOU again. Send at most one request every 3 seconds.
- [x] `openspec/project.md` §3 — row `apps/back/src/site-filter/`. §4 — `IsPlainText()` in the row "DTO". §8 — the seed also writes the filter catalogs.
- [x] `openspec/README.md` §10 — the terms "Site filter", "Site filter catalog", "Site key" and "Retired filter" with `(NEW in change 261223-0912)`.
- [x] `docs/user-data-architecture.md` — set the status of the table to "built".
- [x] At the archive (README §9): make `openspec/specs/site-filter/spec.md`.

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

Before the code, the tests failed as expected: the module `site-filter-rules.js` did not exist.

Run on 2026-12-23 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`):

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter @repo/shared test` | 9 files, 53 tests pass                                       |
| `pnpm --filter back test`         | 39 files, 295 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 57 tests pass                                      |
| `pnpm --filter back test:db`      | 15 files, 102 tests pass                                     |
| `pnpm test:scripts`               | 47 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |

The migration `20261223111502_site_filter_catalog` was applied, rolled back with `down.sql` and applied again on the test database. `prisma migrate diff` then shows no difference from `schema.prisma`.

`pnpm --filter back db:seed` on the development database writes 2 catalogs, and a second run writes 0.

Check of `design.md` §5 on 2026-12-23 with 8 requests: the search page of Djinni has the same 4 parameters with the same values. The DOU RSS with the keyword `react` gives 25 items, and with `remote=` it gives 25 remote items. With `exp=1-3&remote=` it gives 3 items. With the keyword `qa` and `city=Одеса` it gives 2 items, both in Odesa.
