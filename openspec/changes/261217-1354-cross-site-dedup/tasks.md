# Tasks — 261217-1354 Cross-site deduplication

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/vacancy/dedup-key.spec.ts` — "Dedup key", and each row of `design.md` §2.
- [ ] `apps/back/test/vacancy-ingest.db-spec.ts` — update "New posting"; add "Same vacancy on two sites", "Anonymous vacancies of one site", "Parallel site jobs make one vacancy" (two `PrismaClient` objects, `Promise.all`).

Run `pnpm --filter back test dedup-key` and `pnpm --filter back test:db vacancy-ingest`. Expected failure: `dedup-key.ts` and the column `dedup_key` do not exist.

## 2. Code (step 5)

- [ ] `apps/back/prisma/schema.prisma` — `Vacancy.dedupKey` mapped to `dedup_key`, `varchar(520)`, with `@@index([dedupKey])` (CD1).
- [ ] Run `pnpm --filter back db:migrate --create-only --name vacancy_dedup_key`. Edit `migration.sql`: add the column as null, fill `'legacy:' || id`, then set `NOT NULL`. Write `down.sql` (rule DB8 of change `261217-1318`) and check both on the test database.
- [ ] NEW `apps/back/src/vacancy/dedup-key.ts` — `dedupKey(draft)` with the steps of `design.md` §2 (CD2).
- [ ] `apps/back/src/vacancy/ingest.service.ts` — for a new posting: the lock, the candidate search and the link (CD3, CD4); the `debug` log line (CD6).
- [ ] `openspec/README.md` §10 — the term "Dedup key" with `(NEW in change 261217-1354)`.
- [ ] `docs/scraper-architecture.md` §7 — link the key rules to `dedup-key.ts`; the legal forms list.
- [ ] At the archive (README §9): merge the delta into `openspec/specs/vacancy-ingest/spec.md`.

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
