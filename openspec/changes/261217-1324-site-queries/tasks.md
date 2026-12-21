# Tasks — 261217-1324 Shared site queries

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `packages/shared/src/utils/string.spec.ts` — "Collapse spaces".
- [x] NEW `apps/back/src/site-query/site-query.service.spec.ts` — "Normalized site query", "Site query hash".
- [x] NEW `apps/back/test/site-query.db-spec.ts` — "One row for equal site queries", "Active site queries", "Pinned test site queries".

Run `pnpm --filter @repo/shared test string`, `pnpm --filter back test site-query` and `pnpm --filter back test:db site-query`. Expected failure: the files `string.ts` and `site-query.service.ts` do not exist.

Result (2026-12-21): the 3 files fail for the expected reason: `Cannot find module './string.js'`, `'./site-query.service.js'` and `'../src/site-query/site-query.seed.js'`.

## 2. Code (step 5)

- [ ] NEW `packages/shared/src/utils/string.ts` — `collapseSpaces()` with a one-sentence JSDoc. Export it from `packages/shared/src/index.ts` (SQ8).
- [ ] `docs/general-utility.md` §4.1 — row of `collapseSpaces(text)` "(whitespace, normalize)".
- [ ] `apps/back/prisma/schema.prisma` — enum `Site`, model `SiteQuery` mapped to `site_query` (`design.md` §2) (SQ1, SQ2).
- [ ] Run `pnpm --filter back db:migrate --name site_query`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [ ] NEW `apps/back/src/site-query/site-query.types.ts` — `SiteQueryDraft`, `SiteFilter`, `SiteQueryError`, `SITE_IDS`.
- [ ] NEW `apps/back/src/site-query/site-query.service.ts` — `normalize()`, `hashOf()` with `node:crypto`, `findOrCreate()` with `createMany({ skipDuplicates: true })` (no raw SQL, SEC-03.1), `pin()`, `listActive()` (SQ3–SQ6).
- [ ] NEW `apps/back/src/site-query/site-query.module.ts` — exports `SiteQueryService`. Import it in `app.module.ts` and `worker.module.ts`.
- [ ] NEW `apps/back/src/site-query/site-query.seed.ts` (`seedSiteQueries()`), NEW entry `apps/back/src/seed.ts`, `migrations.seed` in `apps/back/prisma.config.ts`, script `db:seed` in `apps/back/package.json` (SQ7).
- [ ] `openspec/project.md` §3 — rows `apps/back/src/site-query/` and `apps/back/src/seed.ts`. §8 — command `pnpm --filter back db:seed`. `README.md` "Database" — the seed step.
- [ ] `openspec/README.md` §10 — the terms "Site query", "Pinned site query", "Active site query" with `(NEW in change 261217-1324)`.
- [ ] `docs/scraper-architecture.md` §6.1 — `site_query` has `pinned`, no active flag.
- [ ] At the archive (README §9): make `openspec/specs/site-query/spec.md`.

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
