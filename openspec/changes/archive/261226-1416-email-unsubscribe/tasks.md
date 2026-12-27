# Tasks — 261226-1416 Unsubscribe from the email digest

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/email-unsubscribe.db-spec.ts` — "Turn the digest off with a token".
- [x] `apps/back/src/email-digest/digest-template.spec.ts` — "Unsubscribe link in the email", scenario "Footer has the link".
- [x] `apps/back/test/email-digest.db-spec.ts` — "Unsubscribe link in the email", scenario "Headers of the mail services".
- [x] NEW `apps/front/src/features/unsubscribe/unsubscribe-form.spec.tsx` — "Unsubscribe page".
- [x] NEW `apps/front/src/app/api/unsubscribe/route.spec.ts` — "One-click unsubscribe".
- [x] `apps/front/src/app/pages.spec.tsx` — the new row of the page list in "Title and heading of each page".

Run `pnpm --filter back test:db email` and `pnpm --filter front test unsubscribe pages`. Expected failure: the endpoint returns `404`, and the page and the Route Handler do not exist.

## 2. Code (step 5)

- [x] NEW `apps/back/src/email-digest/unsubscribe/` — the module, the controller with `@Public()`, the service and `dto/unsubscribe.dto.ts` with `@IsUUID(4) token` (UN1, UN2). Import the module in `app.module.ts`. The API does not import `EmailDigestModule`: the job runs only in the worker.
- [x] `apps/back/src/email-digest/digest-template.ts`, `email-digest.job.ts` — the link and the headers (UN6).
- [x] NEW `apps/front/src/app/(public)/unsubscribe/page.tsx`, NEW `apps/front/src/features/unsubscribe/unsubscribe-form.tsx`, NEW `unsubscribe.api.ts` in the same folder — `design.md` §2 (UN3).
- [x] `apps/front/src/lib/routes.ts` — the rows of `/unsubscribe` in `ROUTE_ACCESS` (`public`) and `paths`.
- [x] NEW `apps/front/src/app/api/unsubscribe/route.ts` — `design.md` §3 (UN4, UN5).
- [x] `apps/front/src/test/mock-back-app.ts` — the endpoint.
- [x] `docs/security.md` — the exception of SEC-01.14 (UN5).
- [x] `docs/user-data-architecture.md` — the endpoint. `docs/mailer-architecture.md` — the status line and §10.
- [x] `openspec/README.md` §10 — the term "Unsubscribe token" (the ID of a digest in the links of its email: it can only turn the digest off) with `(NEW in change 261226-1416)`.
- [x] At the archive (README §9): make `openspec/specs/email-unsubscribe/spec.md`. Update `email-digest` and the page list of `front-pages`.

## 3. Checks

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
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

## 4. Results

Before the code, the tests failed as expected: the endpoint returned `404`, and the page, the Route Handler and the link of the email did not exist.

Run on 2026-12-27 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18):

| Command                      | Result                   |
| ---------------------------- | ------------------------ |
| `pnpm --filter back test`    | 51 files, 366 tests pass |
| `pnpm --filter back test:db` | 26 files, 256 tests pass |
| `pnpm --filter front test`   | 69 files, 319 tests pass |
| `pnpm lint`                  | 0 errors, 0 warnings     |
| `pnpm build`                 | 3 tasks pass             |
| `pnpm security:check`        | 0 errors                 |

The built apps also ran together with a local database. `POST /api/unsubscribe` with a form body and an `Origin` of another site returned `200` and turned the digest off. `GET` returned `303` and changed nothing. In Chromium with `CSP_MODE=enforce`, the button of the page turned the digest off.
