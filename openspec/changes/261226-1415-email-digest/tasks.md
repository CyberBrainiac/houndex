# Tasks — 261226-1415 Daily email digest

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/test/email-digest.db-spec.ts` — "Vacancies of a digest", "One digest a day", "Errors of the digest", "Order of the customers". Use a fake `EMAIL_SENDER` and a fake `ALERT_PORT`.
- [ ] NEW `apps/back/src/email-digest/digest-template.spec.ts` — "Content of the digest email".
- [ ] NEW `apps/back/src/worker.module.spec.ts` — "Digest job of the worker".
- [ ] `packages/shared/src/utils/string.spec.ts`, `date.spec.ts` — "Escaped HTML", "Day in Kyiv".
- [ ] NEW `packages/shared/src/vacancy-text.spec.ts` — "Salary text" and "Name of a site" of `vacancy-pages`. They move from `apps/front/src/features/vacancies/vacancy.spec.ts`.

Run `pnpm --filter @repo/shared test`, `pnpm --filter back test digest worker.module` and `pnpm --filter back test:db email-digest`. Expected failure: the folder `email-digest/` and the shared functions do not exist.

## 2. Code (step 5)

- [ ] `packages/shared/src/utils/string.ts` — `escapeHtml()`. `packages/shared/src/utils/date.ts` — `kyivDay()` from `apps/back/src/vacancy/dedup-key.ts` (ED2, ED8). Add the 2 rows to `docs/general-utility.md`.
- [ ] NEW `packages/shared/src/vacancy-text.ts` — `siteName()`, `salaryText()` and `placeText()` from `apps/front/src/features/vacancies/vacancy.ts` (ED9). Change the imports of the front app.
- [ ] `apps/back/prisma/schema.prisma` — model `EmailDigest` and the enum (`design.md` §2) (ED2).
- [ ] Run `pnpm --filter back db:migrate --name email_digest`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [ ] `apps/back/src/vacancy-feed/feed-sql.ts`, `vacancy-feed.service.ts` — the query of `design.md` §5 and `listFoundBetween()` (ED4). `vacancy-feed.module.ts` exports the service.
- [ ] NEW `apps/back/src/email-digest/digest-template.ts` (ED8, ED9).
- [ ] `apps/back/src/alerts/alert-port.ts` — the type `email.stopped` (ED6).
- [ ] NEW `apps/back/src/email-digest/email-digest.job.ts`, `email-digest.module.ts` (ED1–ED7).
- [ ] `apps/back/src/worker.module.ts` — the job in `workerHandlers()`, the module in `handlerModules`, the log line (ED10).
- [ ] NEW `apps/back/src/email-digest/run-digest.ts`, `preview-digest.ts`. Add the scripts to `apps/back/package.json` and the folder to `.gitignore` (ED11).
- [ ] Look at the preview in a browser with a width of 720px and 375px.
- [ ] `docs/scraper-architecture.md` §5.3 — the row of the job. `docs/scraper-architecture.md` §9 — the row of the alert.
- [ ] `docs/user-data-architecture.md` — the table. `docs/mailer-architecture.md` — the status line and §10.
- [ ] `README.md` — the 2 scripts and the steps for a test email. `openspec/project.md` §3 and §8 — the folder and the scripts.
- [ ] `openspec/README.md` §10 — 2 terms with `(NEW in change 261226-1415)`. "Digest period": the time from the end of the last sent digest to 5 minutes before the run. "First find": the first time that a search request link of the customer found a vacancy.
- [ ] At the archive (README §9): make `openspec/specs/email-digest/spec.md`. Update `shared-helpers` and `vacancy-pages`.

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
pnpm --filter front test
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

Not started.
