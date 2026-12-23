# Tasks — 261223-0912 Site filter catalog

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/site-filter/site-filter-rules.spec.ts` — "Rules of a catalog".
- [ ] NEW `apps/back/test/site-filter.db-spec.ts` — the other requirements. Build the app with `createTestApp({ verifier })`.

Run `pnpm --filter back test site-filter` and `pnpm --filter back test:db site-filter`. Expected failure: the files of `apps/back/src/site-filter/` do not exist.

## 2. Code (step 5)

- [ ] `apps/back/prisma/schema.prisma` — model `SiteFilterCatalog` (`design.md` §2) (SF1).
- [ ] Run `pnpm --filter back db:migrate --name site_filter_catalog`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [ ] NEW `packages/shared/src/site-filter.ts` — the types of `design.md` §6. Export them from `packages/shared/src/index.ts`.
- [ ] NEW `apps/back/src/common/dto/plain-text.decorator.ts` — `IsPlainText(min, max)` for a text with no control character (SF4).
- [ ] NEW `apps/back/src/site-filter/dto/create-site-filter-catalog.dto.ts` — nested classes with `@ValidateNested({ each: true })` and `@Type()` (rules 1–5) (SF4). NEW `dto/site-param.dto.ts` — `site` with `@IsIn(SITE_IDS)`.
- [ ] NEW `apps/back/src/site-filter/site-filter-rules.ts` — `checkCatalogRules()` (rules 6–10) (SF5, SF6).
- [ ] NEW `apps/back/src/site-filter/site-filter.service.ts` — `active(site)`, `listActive()`, `listVersions()`, `createVersion()`, `readCatalog()` (SF2–SF9).
- [ ] NEW `apps/back/src/site-filter/site-filter.controller.ts` — the 3 routes, `@Roles('admin')` on the admin routes (SF7–SF9).
- [ ] NEW `apps/back/src/site-filter/site-filter.module.ts` — exports `SiteFilterService`. Import it in `app.module.ts`.
- [ ] NEW `apps/back/src/site-filter/site-filter.seed.ts` — `seedSiteFilterCatalogs()` with `design.md` §5. Call it in `apps/back/src/seed.ts` (SF10).
- [ ] Before the seed, compare §5 with the search pages of Djinni and DOU again. Send at most one request every 3 seconds.
- [ ] `openspec/project.md` §3 — row `apps/back/src/site-filter/`. §4 — `IsPlainText()` in the row "DTO". §8 — the seed also writes the filter catalogs.
- [ ] `openspec/README.md` §10 — the terms "Site filter", "Site filter catalog", "Site key" and "Retired filter" with `(NEW in change 261223-0912)`.
- [ ] `docs/user-data-architecture.md` — set the status of the table to "built".
- [ ] At the archive (README §9): make `openspec/specs/site-filter/spec.md`.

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
