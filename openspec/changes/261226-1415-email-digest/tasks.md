# Tasks — 261226-1415 Daily email digest

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/email-digest.db-spec.ts` — "Vacancies of a digest", "One digest a day", "Errors of the digest", "Order of the customers". Use a fake `EMAIL_SENDER` and a fake `ALERT_PORT`.
- [x] NEW `apps/back/src/email-digest/digest-template.spec.ts` — "Content of the digest email".
- [x] NEW `apps/back/src/worker.module.spec.ts` — "Digest job of the worker".
- [x] `packages/shared/src/utils/string.spec.ts`, `date.spec.ts` — "Escaped HTML", "Day in Kyiv".
- [x] NEW `packages/shared/src/vacancy-text.spec.ts` — "Salary text" and "Name of a site" of `vacancy-pages`. They move from `apps/front/src/features/vacancies/vacancy.spec.ts`.

Run `pnpm --filter @repo/shared test`, `pnpm --filter back test digest worker.module` and `pnpm --filter back test:db email-digest`. Expected failure: the folder `email-digest/` and the shared functions do not exist.

## 2. Code (step 5)

- [x] `packages/shared/src/utils/string.ts` — `escapeHtml()`. `packages/shared/src/utils/date.ts` — `kyivDay()` from `apps/back/src/vacancy/dedup-key.ts` (ED2, ED8). Add the 2 rows to `docs/general-utility.md`.
- [x] NEW `packages/shared/src/vacancy-text.ts` — `siteName()`, `salaryText()` and `placeText()` from `apps/front/src/features/vacancies/vacancy.ts` (ED9). Change the imports of the front app.
- [x] `apps/back/prisma/schema.prisma` — model `EmailDigest` and the enum (`design.md` §2) (ED2).
- [x] Run `pnpm --filter back db:migrate --name email_digest`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [x] `apps/back/src/vacancy-feed/feed-sql.ts`, `vacancy-feed.service.ts` — the query of `design.md` §5 and `listFoundBetween()` (ED4). `vacancy-feed.module.ts` exports the service.
- [x] NEW `apps/back/src/email-digest/digest-template.ts` (ED8, ED9).
- [x] `apps/back/src/alerts/alert-port.ts` — the type `email.stopped` (ED6).
- [x] NEW `apps/back/src/email-digest/email-digest.job.ts`, `email-digest.module.ts` (ED1–ED7).
- [x] `apps/back/src/worker.module.ts` — the job in `workerHandlers()`, the module in `handlerModules`, the log line (ED10).
- [x] NEW `apps/back/src/email-digest/run-digest.ts`, `preview-digest.ts`. Add the scripts to `apps/back/package.json` and the folder to `.gitignore` (ED11).
- [x] Look at the preview in a browser with a width of 720px and 375px.
- [x] `docs/scraper-architecture.md` §5.3 — the row of the job. `docs/scraper-architecture.md` §9 — the row of the alert.
- [x] `docs/user-data-architecture.md` — the table. `docs/mailer-architecture.md` — the status line and §10.
- [x] `README.md` — the 2 scripts and the steps for a test email. `openspec/project.md` §3 and §8 — the folder and the scripts.
- [x] `openspec/README.md` §10 — 2 terms with `(NEW in change 261226-1415)`. "Digest period": the time from the end of the last sent digest to 5 minutes before the run. "First find": the first time that a search request link of the customer found a vacancy.
- [x] At the archive (README §9): make `openspec/specs/email-digest/spec.md`. Update `shared-helpers` and `vacancy-pages`.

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

Before the code, the tests failed as expected: the folder `email-digest/` and the shared functions did not exist.

Run on 2026-12-27 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18):

| Command                           | Result                   |
| --------------------------------- | ------------------------ |
| `pnpm --filter @repo/shared test` | 10 files, 59 tests pass  |
| `pnpm --filter back test`         | 51 files, 365 tests pass |
| `pnpm --filter back test:db`      | 25 files, 249 tests pass |
| `pnpm --filter front test`        | 67 files, 310 tests pass |
| `pnpm helpers:check`              | 0 errors                 |
| `pnpm lint`                       | 0 errors, 0 warnings     |
| `pnpm build`                      | 3 tasks pass             |
| `pnpm security:check`             | 0 errors                 |

`down.sql` and a second `db:deploy` work on the test database. The script `email:digest` ran 2 times on a development database with the log sender: the first run gave 1 digest, the second one gave none. With `NODE_ENV=production` and no key, it stopped with an error. The preview was checked with a width of 720px and 375px. No email went to the real Resend.
