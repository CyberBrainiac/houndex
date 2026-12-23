# Project context: Job Search Automation Tool

Read this file before you read or write a specification. It describes the project and the code. `specs/` holds the current requirements of each capability.
For the Claude tools of this repository, read [`../docs/claude-code-tools-setup.md`](/docs/claude-code-tools-setup.md).

## 1. Product

Job Search Automation Tool keeps a person informed about the latest vacancies on different job aggregator platforms.
It saves information about companies and HR contacts. It also helps to find people on LinkedIn.

The back app has the vacancy scrapers of 3 sites ([`../docs/scraper-architecture.md`](/docs/scraper-architecture.md)), and the accounts, the site filters, the search requests, the vacancy statuses and the feed of the customers ([`../docs/user-data-architecture.md`](/docs/user-data-architecture.md)). The front app has the basic pages with demo data. No sign-in exists yet, so the endpoints of a customer answer `401`.

## 2. Stack

| Part                  | Technology                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Runtime               | Node.js 26 LTS, exact version in `.nvmrc` (CI reads it), `engines.node` `>=26 <27`                       |
| Monorepo              | pnpm 12 workspaces + Turborepo 2                                                                         |
| Back app              | NestJS 12 on Express, ES modules (`"type": "module"`), port 3000 (`PORT`)                                |
| Front app             | Next.js 16 (App Router) + React 19 + Tailwind CSS 4, port 3001                                           |
| Language              | TypeScript, `strict` (`tsconfig.base.json`)                                                              |
| Back unit tests       | Vitest 4 (`vitest.config.ts`)                                                                            |
| Back end-to-end tests | Vitest 4 + supertest (`vitest.config.e2e.ts`)                                                            |
| Front data cache      | React Query 5 (`@tanstack/react-query`), devtools in development                                         |
| Front unit tests      | Vitest 4 (`apps/front/vitest.config.ts`, environment `node`), `jsdom` and Testing Library for React code |
| Journey tests         | Playwright (`apps/front/playwright.config.ts`), Chromium                                                 |
| Lint                  | oxlint (back), ESLint 9 with `eslint-config-next` (front)                                                |
| Format                | Prettier (back: single quotes, trailing commas)                                                          |
| Shared types          | `@repo/shared` in `packages/shared`, built with `tsc` to `dist/`                                         |
| Shared unit tests     | Vitest 4 (`packages/shared/vitest.config.ts`, environment `node`)                                        |
| Database              | PostgreSQL 18 (built-in locale `C.UTF-8`) with Prisma 7 and the driver adapter `@prisma/adapter-pg`      |

## 3. Repository map

| Path                                            | Content                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/back/src/main.ts`                         | Bootstrap. Reads `PORT` and logs the URL.                                                                                                                                                                                                                                                                                                                                                                                |
| `apps/back/src/worker.ts`                       | The entry point of the worker: `bootstrapWorker()` of `worker-bootstrap.ts` starts `WorkerModule` with no HTTP server (change `261217-1319`)                                                                                                                                                                                                                                                                             |
| `apps/back/src/worker.module.ts`                | `WorkerModule.register(env)`: `DatabaseModule`, `QueueModule.forWorker(handlers, modules)` and the one list of the job handlers, `workerHandlers(env)` (changes `261217-1319`, `261217-1325`)                                                                                                                                                                                                                            |
| `apps/back/src/app.module.ts`                   | Root module. Imports all feature modules.                                                                                                                                                                                                                                                                                                                                                                                |
| `apps/back/src/health/`                         | `GET /health`: the health route for hosts and container checks (change `261208-1519`)                                                                                                                                                                                                                                                                                                                                    |
| `apps/back/src/user-account/`                   | `UserAccountModule`: the accounts of the customers. `GET /me`, `DELETE /me`, and `UserAccountService.signIn()` for the sign-in change (change `261223-0911`)                                                                                                                                                                                                                                                             |
| `apps/back/src/<name>/`                         | Feature modules: controller, service, module, spec files, for example `site-query/` and `scrape/`                                                                                                                                                                                                                                                                                                                        |
| `apps/back/src/common/`                         | Code that all back modules use: errors, filters, interceptors, pipes, DTOs, auth guards                                                                                                                                                                                                                                                                                                                                  |
| `apps/back/src/common/config/`                  | The env variables of the back app: `parseEnv()`, and `loadEnvFile()` for `apps/back/.env` in development                                                                                                                                                                                                                                                                                                                 |
| `apps/back/src/common/outbound/`                | Outbound requests to job platforms and to the bank: `safeFetch()`, `fetchJson()`, `ALLOWED_HOSTS`                                                                                                                                                                                                                                                                                                                        |
| `apps/back/src/common/database/`                | `DatabaseModule` (global) and `PrismaService`: the database client (change `261217-1318`)                                                                                                                                                                                                                                                                                                                                |
| `apps/back/src/common/queue/`                   | The job queue: `JobHandler`, `QueueService` (pg-boss in the schema `pgboss`), `QueueModule.forWorker()` of the worker and `QueueModule.forApi()` of the API (no connection until the first send), `QueueSender` to send a job (changes `261217-1319`, `261217-1325`)                                                                                                                                                     |
| `apps/back/src/site-query/`                     | `SiteQueryModule`, `SiteQueryService`: the shared site queries, their normalization, hash and active list, and `seedSiteQueries()` (change `261217-1324`)                                                                                                                                                                                                                                                                |
| `apps/back/src/site-filter/`                    | `SiteFilterModule`: the site filter catalog, one row for each version. `GET /site-filters` for the form, `/admin/site-filters/:site` for the admin, `SiteFilterService.active()`, `paramsOf()` with the site keys for the scraper (change `261223-0913`), and `seedSiteFilterCatalogs()` with the first versions (change `261223-0912`)                                                                                  |
| `apps/back/src/search-request/`                 | `SearchRequestModule`: the search requests of a customer, their division into site queries and the links with the history. `GET`, `POST /search-requests`, `GET`, `PUT`, `DELETE /search-requests/:id` (change `261223-0914`)                                                                                                                                                                                            |
| `apps/back/src/user-vacancy/`                   | `UserVacancyModule`: the status of a vacancy for a customer and the history of the changes. `PUT /vacancies/:id/status`. `vacancyAccessSql()`: the rule of who can open a vacancy (change `261223-0916`)                                                                                                                                                                                                                 |
| `apps/back/src/vacancy-feed/`                   | `VacancyFeedModule`: the vacancies that the searches of a customer found. `GET /vacancies` (the feed with filters), `GET /vacancies/:id` (all data with `foundBy`), `GET /applications`. `feed-sql.ts` has the queries, `vacancy-view.ts` has the main posting (change `261223-0917`)                                                                                                                                    |
| `apps/back/src/currency-rate/`                  | `CurrencyRateModule`, `CurrencyRateJob`: each day at 09:00, and at its start when the rates are missing, old or not from the main source, the worker writes the USD value of UAH and EUR to `currency_rate` (change `261223-0915`). `CurrencyRateReader` reads the currency sources of `sources/` (`nbu`, `frankfurter`) in the order of `CURRENCY_RATE_SOURCES` (change `261223-1521`)                                  |
| `apps/back/src/seed.ts`                         | The seed of the database: pins the test site queries and writes the first site filter catalogs. `pnpm --filter back db:seed` builds it and runs `dist/seed.js` (change `261217-1324`)                                                                                                                                                                                                                                    |
| `apps/back/src/scrape/`                         | The scrape cycles and the run log: `ScrapeCycleJob`, `ScrapeSiteJob` (one queue for each site), `RunLogService`, `SITE_QUERY_RUNNER` (change `261217-1325`); `ScrapeRequestModule` with the send-only queue of the API and `ScrapeRequestService` (`261223-0914`); errors and snapshots (`261217-1330`); the engine in `engine/` (`261217-1331`); `ScrapeDeadJob` on the dead-letter queue `scrape-dead` (`261217-1355`) |
| `apps/back/src/scrape/status/`                  | `GET /admin/scrape-status` for the role `admin` and `isStale()` (change `261217-1357`)                                                                                                                                                                                                                                                                                                                                   |
| `apps/back/src/scrape/*.job.ts`                 | The jobs of the scraper: cycle, site, dead letter, `StaleCheckJob` (`261217-1357`), `DailyMaintenanceJob` (`261217-1358`)                                                                                                                                                                                                                                                                                                |
| `apps/back/src/vacancy/`                        | `VacancyModule`, `IngestService`: the postings of the sites, their canonical vacancies and the match rows of the site queries; the sink of the scrape engine (change `261217-1337`); `dedupKey()` links a new posting to the vacancy of the same key on another site (`261217-1354`)                                                                                                                                     |
| `apps/back/src/vacancy/freshness.ts`            | `FRESH_DAYS`, `freshSince()`, `isFreshPosting()`, `freshPostingSql()`: the fresh vacancy rule of all parts of the scraper (change `261217-1358`)                                                                                                                                                                                                                                                                         |
| `apps/back/src/vacancy/salary-usd.ts`           | `monthlySalaryUsdSql()`: the SQL of the salary of a posting for one month in USD (change `261223-0915`)                                                                                                                                                                                                                                                                                                                  |
| `apps/back/src/alerts/`                         | `AlertsModule`, `ALERT_PORT`, `OutboxAlertService`: the alert events of the scraper in the outbox table `alert_event` and in the log (change `261217-1355`)                                                                                                                                                                                                                                                              |
| `apps/back/prisma/`                             | `schema.prisma` and `migrations/` (each with `migration.sql` and `down.sql`). `apps/back/prisma.config.ts` gives the paths and `DATABASE_URL`                                                                                                                                                                                                                                                                            |
| `apps/back/src/generated/prisma/`               | The Prisma client that `prisma generate` makes at each install. Not in Git, no lint                                                                                                                                                                                                                                                                                                                                      |
| `scripts/dev-db/`                               | `create-databases.sql`: the role and the databases of the developer PC (README "Database")                                                                                                                                                                                                                                                                                                                               |
| `apps/back/test/`                               | End-to-end tests (`*.e2e-spec.ts`) and database tests (`*.db-spec.ts`)                                                                                                                                                                                                                                                                                                                                                   |
| `apps/back/test/helpers/`                       | Shared helpers of the `http` tests: `createTestApp()`, `expectSafeError()`, `expectNoSecretKeys()`                                                                                                                                                                                                                                                                                                                       |
| `apps/front/src/app/`                           | App Router: the root `layout.tsx`, `globals.css`, the route groups `(public)` and `(app)/(protected)` with their layouts, and one folder for each route. A group name is not in the URL (change `261222-0652`). The group `(app)` keeps the header off the not found page: Next.js puts `not-found.tsx` of `src/app/` in each route group of the first level, below its layout (change `261223-1352`)                    |
| `apps/front/src/features/<feature>/`            | The code of one feature: types, data functions, components. A `page.tsx` has only the guard, the parameters and one component of the feature (change `261222-0652`). A component gets data only from the data functions in `<feature>.api.ts`. Today they read the demo store. A back change replaces their bodies with calls of `api` (change `261222-0653`)                                                            |
| `apps/front/src/lib/demo/`                      | The demo data in the memory of the browser: `demoStore()`, `demoCall()`, `resetDemoStore()`, `demoError()`. Only the data functions and the tests use it (change `261222-0653`)                                                                                                                                                                                                                                          |
| `apps/front/src/test/`                          | Shared helpers and data of the front unit tests                                                                                                                                                                                                                                                                                                                                                                          |
| `apps/front/src/lib/api/`                       | The API layer: `api`, `ApiError` ([`docs/api-layer-client.md`](/docs/api-layer-client.md))                                                                                                                                                                                                                                                                                                                               |
| `apps/front/src/lib/routes.ts`                  | `ROUTE_ACCESS` (the access level of each page) and `paths` (the addresses for links) (change `261222-0651`)                                                                                                                                                                                                                                                                                                              |
| `apps/front/src/lib/session/`                   | `getSession()`: the one source of the session; the guards `requireSession()` and `requireAdmin()`; the Server Actions of the demo session (change `261222-0651`)                                                                                                                                                                                                                                                         |
| `apps/front/src/lib/errors/`                    | The error report of the front app: `reportClientError()`, the global listeners ([`docs/frontend-error-handling.md`](/docs/frontend-error-handling.md))                                                                                                                                                                                                                                                                   |
| `apps/front/src/instrumentation-client.ts`      | Runs in the browser before React starts: installs the global error listeners                                                                                                                                                                                                                                                                                                                                             |
| `apps/front/src/lib/security-headers.ts`        | The security headers of each response, used by `next.config.ts`                                                                                                                                                                                                                                                                                                                                                          |
| `apps/front/src/proxy.ts`                       | Runs before each page request: makes the CSP nonce and sends the policy                                                                                                                                                                                                                                                                                                                                                  |
| `apps/front/src/lib/csp.ts`                     | `buildCsp()`: the Content Security Policy of a page response                                                                                                                                                                                                                                                                                                                                                             |
| `apps/front/src/app/api/csp-report/`            | `POST /api/csp-report`: logs the CSP violation reports of the browser                                                                                                                                                                                                                                                                                                                                                    |
| `apps/front/journey/`                           | Journey tests (`*.journey.ts`), run by Playwright                                                                                                                                                                                                                                                                                                                                                                        |
| `apps/front/src/lib/safe-content/`              | `sanitizeHtml()` of outside HTML. `SafeHtml` of `@/components/safe-html` renders it.                                                                                                                                                                                                                                                                                                                                     |
| `apps/front/src/lib/query-client.ts`            | The React Query client and its defaults: `makeQueryClient()`, `getQueryClient()`                                                                                                                                                                                                                                                                                                                                         |
| `apps/front/src/lib/connection-status.ts`       | The connection status of the browser: online, offline, server unreachable                                                                                                                                                                                                                                                                                                                                                |
| `apps/front/src/app/providers.tsx`              | `Providers`: the providers of all pages (React Query)                                                                                                                                                                                                                                                                                                                                                                    |
| `apps/front/src/components/`                    | UI components that more than one page uses: `ErrorScreen`, `ErrorBlock`, `CtaButton`, `CtaLink`, `PawTrail`, `DogPicture`, `FormField`, `ConfirmButton`, `SiteHeader`, `HeaderMenu`, `NavLinks`, `Carousel`, and the class lists of `styles.ts` (change `261222-1403`, `docs/design-system/`)                                                                                                                            |
| `apps/front/src/features/home/`                 | The parts and the texts of the home page (change `261223-1353`)                                                                                                                                                                                                                                                                                                                                                          |
| `apps/front/public/`                            | Static files                                                                                                                                                                                                                                                                                                                                                                                                             |
| `packages/shared/src/`                          | Interfaces and types that the back app and the front app both use (`@repo/shared`)                                                                                                                                                                                                                                                                                                                                       |
| `apps/back/Dockerfile`, `apps/front/Dockerfile` | The container images of the apps. Build them from the repository root (README "Docker", change `261208-1526`)                                                                                                                                                                                                                                                                                                            |
| `.dockerignore`                                 | The files that stay out of the build context of the images: `node_modules`, builds, `.env` files (SEC-07.9)                                                                                                                                                                                                                                                                                                              |
| `scripts/`                                      | Repository scripts: `security-check.mjs` (`pnpm security:check`), `helpers-check.mjs` (`pnpm helpers:check`) and their `node:test` tests. `scripts/docker/`: the smoke tests of the images (`pnpm test:docker`)                                                                                                                                                                                                          |
| `openspec/`                                     | Specifications (`README.md` gives the process)                                                                                                                                                                                                                                                                                                                                                                           |
| `docs/`                                         | Docs for developers                                                                                                                                                                                                                                                                                                                                                                                                      |

### Shared package (`packages/shared`)

`@repo/shared` holds the interfaces of the data that goes between the back app and the front app: request bodies, response bodies, error bodies.

- Put a type in `@repo/shared` only when both apps use it. A type for one app stays in that app.
- Write one file for each topic in `packages/shared/src/`, for example `vacancy.ts`.
- Export each file from `packages/shared/src/index.ts`. Write the `.js` extension: `export type { Vacancy } from './vacancy.js'`.
- Import with `import type { Vacancy } from '@repo/shared'` in both apps. Do not import from a file path such as `@repo/shared/src/...`.
- The package compiles to `dist/`, and both apps read `dist/`. `turbo.json` builds it before `build` and `dev` (`dependsOn: ["^build"]`). `pnpm dev` also runs `tsc --watch` on it.
- The type check of the IDE reads `src/`, so a new export shows with no build. The export condition `@repo/source` in `packages/shared/package.json` points to `src/index.ts`. `apps/back/tsconfig.json` and `apps/front/tsconfig.json` use it with `customConditions`. `apps/back/tsconfig.build.json` sets `customConditions: []`, so the build and Node read `dist/`.
- After you add the package to a new app, add `"@repo/shared": "workspace:*"` to the `dependencies` of that app and run `pnpm install`.
- Put only types and interfaces in the package for now. A value (an `enum`, a constant, a function) also works, because the package compiles to JavaScript, but a change must give the reason in `design.md`.
- Exception: a helper function that uses only TypeScript and the JavaScript API of both Node.js and browsers goes in `src/utils/<topic>.ts` with no reason in `design.md`. Add its row to [`docs/general-utility.md`](/docs/general-utility.md).
- `vacancy-status.ts` holds the lists of the vacancy statuses (change `261223-0916`).
- `error-codes.ts` and `http-status-messages.ts` hold values: `ERROR_TABLE`, `ErrorCodes`, `CODE_BY_STATUS`, `isErrorCode()` and `HTTP_STATUS_MESSAGES` (change `261124-0853`, EH1, EH2).
- The Vitest configs of the back app point `@repo/shared` to `packages/shared/src/index.ts`, so the back tests need no build of the package.
- The unit test of a helper is next to it: `src/utils/<topic>.spec.ts`. `pnpm --filter @repo/shared test` runs it. The build (`tsconfig.build.json`) skips it.

## 4. Anatomy of a back module

The feature modules follow this table. `user-account` is a short example with a controller. `site-query` has no controller. Update this section when a change adds a new kind of part (for example an entity or a DTO).

| Part            | Location                                                                                                                        | Notes                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Module          | `apps/back/src/<name>/<name>.module.ts`                                                                                         | Declares the controller and the service.                                                                                                                                                                                                                                                                                                                                                  |
| Controller      | `apps/back/src/<name>/<name>.controller.ts`                                                                                     | The routes of the module.                                                                                                                                                                                                                                                                                                                                                                 |
| Service         | `apps/back/src/<name>/<name>.service.ts`                                                                                        | The logic. The controller calls it.                                                                                                                                                                                                                                                                                                                                                       |
| Unit tests      | `apps/back/src/<name>/<name>.service.spec.ts`, `<name>.controller.spec.ts`                                                      | Next to the code (§7).                                                                                                                                                                                                                                                                                                                                                                    |
| DTO             | `apps/back/src/<name>/dto/<action>-<name>.dto.ts`                                                                               | The fields of a body, a query or route parameters. Each field has a type decorator and a length or range decorator. `IsPlainText(min, max)` of `apps/back/src/common/dto/` is both for a text that the database stores.                                                                                                                                                                   |
| Page query      | Extend `PageQueryDto` of `apps/back/src/common/dto/`                                                                            | `take` 1–100 (default 20), `skip` 0–2147483647 (default 0).                                                                                                                                                                                                                                                                                                                               |
| ID parameter    | `@Param() { id }: IdParamDto` of `apps/back/src/common/dto/`                                                                    | A database ID from 1 to 2147483647. Another value gives `400`.                                                                                                                                                                                                                                                                                                                            |
| Job handler     | `apps/back/src/<name>/<name>.job.ts`: a class that implements `JobHandler` of `apps/back/src/common/queue/job-handler.ts`       | Add it to `workerHandlers(env)` of `apps/back/src/worker.module.ts`, and its module to `handlerModules`. One class for more queues: a factory provider in the list. The queue options and the schedule (Kyiv time) are in the class. `needsRunAtStart()` (optional) asks for one job at the worker start (change `261223-1523`). To send a job, inject `QueueSender`, not `QueueService`. |
| Site adapter    | `apps/back/src/scrape/sites/<site>/<site>.adapter.ts`: a class that implements `SiteAdapter` of `engine/site-adapter.ts`        | Saved pages of the site in `fixtures/` next to it (tests with no network). Its host in `ALLOWED_HOSTS`. Its entry in `siteAdapters` of `scrape.module.ts`. The worker does not start when an enabled site has no adapter.                                                                                                                                                                 |
| Currency source | `apps/back/src/currency-rate/sources/<id>.source.ts`: a class that implements `CurrencyRateSource` of `currency-rate-source.ts` | A unit test next to it. Its ID in `currency-source-ids.ts`. Its host in `ALLOWED_HOSTS`. Its entry in `currencySources` of `currency-rate.module.ts`. A source with an API key also gets its own env variable. The worker does not start when a listed source is missing.                                                                                                                 |
| Database access | Inject `PrismaService` of `apps/back/src/common/database/`                                                                      | `DatabaseModule` is global: a module needs no import. A table goes in `apps/back/prisma/schema.prisma`, with a migration (README "Database"). Test SQL behavior in `apps/back/test/<name>.db-spec.ts`.                                                                                                                                                                                    |

Body to Prisma and raw SQL: follow `261207-1136-back-input-validation/design.md` §3.

### Registration steps

| New item                        | Register it in                                                                                                                                                                                                                                                                                                   |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Module                          | `apps/back/src/app.module.ts` (`imports`)                                                                                                                                                                                                                                                                        |
| Global exception filter         | `apps/back/src/app.module.ts` (`providers`: `APP_FILTER`, `ERROR_HANDLERS`, `ERROR_LOGGER`)                                                                                                                                                                                                                      |
| Global validation pipe          | `apps/back/src/app.module.ts` (`providers`: `APP_PIPE`, `AppValidationPipe`)                                                                                                                                                                                                                                     |
| Global response interceptor     | `apps/back/src/app.module.ts` (`providers`: `APP_INTERCEPTOR`)                                                                                                                                                                                                                                                   |
| Global guard                    | `apps/back/src/app.module.ts` (`providers`: `APP_GUARD`). The order is `ThrottlerGuard`, `CrossSiteGuard`, `JsonBodyGuard`, `AuthGuard`, `RolesGuard`. A new guard goes after them.                                                                                                                              |
| Public route                    | `@Public()` of `apps/back/src/common/auth/` on the handler, with a reason in the spec                                                                                                                                                                                                                            |
| Admin route                     | `@Roles('admin')` on the handler                                                                                                                                                                                                                                                                                 |
| Session verifier                | `apps/back/src/app.module.ts` (`createSessionVerifier()`, the factory of `SESSION_VERIFIER`). In development with `DEV_ADMIN_TOKEN`, it gives `DevAdminVerifier`, else `NoSessionVerifier`. The sign-in change replaces the factory and deletes `DevAdminVerifier` and `DEV_ADMIN_TOKEN` (change `261223-1259`). |
| Connection to close at the stop | `onApplicationShutdown()` of its provider, not `onModuleDestroy()`: NestJS closes the HTTP server and waits for the running requests between the two (change `261208-1518`, GS3).                                                                                                                                |

Owner filter and security scenarios: follow `261207-1137-back-access-guard/design.md` §3.

## 5. Front registration steps

| New item                       | Register it in                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page (route)                   | A folder `apps/front/src/app/(public)/<route>/` or `apps/front/src/app/(app)/(protected)/<route>/` with `page.tsx`. The folder name is the URL path. Export `metadata.title`, and render one `<main>` with one `<h1>`. Add the page to `ROUTE_ACCESS` of `apps/front/src/lib/routes.ts`. A protected page calls `requireSession()` or `requireAdmin()` first and has no `loading.tsx` (change `261222-0651`). The page pattern is in `261222-0652-page-skeleton/design.md` §4.1. |
| Layout of a group of pages     | `layout.tsx` in the folder of the group                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Provider for all pages         | `apps/front/src/app/providers.tsx` (`Providers`, a Client Component). `src/app/layout.tsx` renders it around `children`.                                                                                                                                                                                                                                                                                                                                                         |
| Error screen of a route folder | `error.tsx` in the folder, only when the folder must keep its layout parts or show another text. It renders `ErrorScreen` of `@/components/error-screen`.                                                                                                                                                                                                                                                                                                                        |

## 6. Conventions

| Topic                       | Convention                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Imports in the back app     | ES modules with `nodenext` resolution: write the `.js` extension in relative imports, for example `import { AppService } from './app.service.js'`.                                                                                                                                                                                                                    |
| Data in Client Components   | `useQuery()` and `useMutation()` of React Query. A `queryFn` gives its `signal` to `api`: `queryFn: ({ signal }) => api.get(path, { signal })`. Server Components do not use React Query: they call `api` directly.                                                                                                                                                   |
| Query keys                  | An array: the feature name, then the parameters, for example `['vacancies', { page: 2 }]`.                                                                                                                                                                                                                                                                            |
| Query errors                | Render `<ErrorBlock error={error} onRetry={() => refetch()} />` of `@/components/error-block` in place of the data. Show the text of an error with `getErrorMessage()` of `@/lib/errors`. Check `error instanceof ApiError` before you read `code` or `details`.                                                                                                      |
| Saved cache                 | None: the React Query cache stays in memory, because the app keeps the contacts of employers and HR.                                                                                                                                                                                                                                                                  |
| Front log                   | Use `logger` of `@/lib/logger`. Do not call `console.*` directly. `logger.debug()` and `logger.info()` write nothing in production.                                                                                                                                                                                                                                   |
| Front errors                | An uncaught error needs no code: the global listeners, React Query and `error.tsx` report it. Report a caught error with `reportClientError(error, 'handled')` of `@/lib/errors` only when the developer must know. The rules are in `docs/frontend-error-handling.md` §6.                                                                                            |
| Outside data                | Show text as React text, HTML only with `SafeHtml`, a link only after `safeHttpUrl()`, and a redirect target only after `safeRedirectPath()` (`@repo/shared`).                                                                                                                                                                                                        |
| Calls to the back app       | Use `api` of `@/lib/api`. Do not call `fetch` directly.                                                                                                                                                                                                                                                                                                               |
| Calls to other servers      | Use `safeFetch()` or `fetchJson()` of `apps/back/src/common/outbound`. Do not call `fetch` or `https` directly. Add the host to `ALLOWED_HOSTS`.                                                                                                                                                                                                                      |
| Helper functions            | Read [`docs/general-utility.md`](/docs/general-utility.md) before you write a helper. Use a listed helper when it fits. A new helper goes where §2 of that page tells, with a row in the same commit.                                                                                                                                                                 |
| Path alias in the front app | `@/*` is `apps/front/src/*`.                                                                                                                                                                                                                                                                                                                                          |
| Shared interfaces           | `import type { ... } from '@repo/shared'` in both apps (§3 "Shared package").                                                                                                                                                                                                                                                                                         |
| Commits                     | Conventional Commits `type(scope): description` (`README.md` "Commit Standards"). Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`. Scopes: `front`, `back`, `openspec`, `root`. Add `(openspec <id>)` at the end of the subject when the commit belongs to a change.                                                                         |
| Branches                    | The work branch is `development`. `main` is the release branch. A pull request merges `development` into `main`. Other branches are `type/short-description`: `feature/`, `bugfix/`, `hotfix/`, `refactor/`, `docs/` (`README.md` "Git Branching Convention").                                                                                                        |
| Line endings                | LF (`.gitattributes`: `* text=auto eol=lf`, `.editorconfig`: UTF-8, LF, 2 spaces, final line end).                                                                                                                                                                                                                                                                    |
| Errors                      | Throw `CustomException` with a code of `ErrorCodes`, for example `throw new CustomException(ErrorCodes.RESOURCE_NOT_FOUND, 'Vacancy 42 not found')`. Add a new code to `ERROR_TABLE`. Write a 4xx message for the customer, with no internal details. A promise with no `await` gets `.catch((e) => logError(toAppError(e, { source: 'job', location: '<name>' })))`. |

## 7. Unit tests

- Back spec files are next to the code: `<name>.service.spec.ts`, `<name>.controller.spec.ts`.
- Vitest runs with `globals: true`: `describe`, `it`, `expect` and `vi` need no import.
- Build a Nest testing module with `Test.createTestingModule({ ... }).compile()` from `@nestjs/testing`. Mock a dependency with `vi.fn()`.
- End-to-end tests start the full `AppModule` and send HTTP requests with supertest.
- Front spec files are next to the code: `<name>.spec.ts`. They run in the environment `node`, and read `@repo/shared` from `src/` (`apps/front/vitest.config.ts`).
- A front test replaces `fetch` with `vi.stubGlobal('fetch', vi.fn())` and the env variables with `vi.stubEnv()`. The helpers are in `apps/front/src/lib/api/test-utils.ts`.
- A test of React code (`<name>.spec.tsx`) has `// @vitest-environment jsdom` on line 1 and renders with `@testing-library/react`.
- Shared spec files are next to the helper: `packages/shared/src/utils/<topic>.spec.ts`. They import the helper from `./<topic>.js` and run in the environment `node`.

## 8. Commands

Run the commands from the repository root.

```bash
pnpm install
```

```bash
pnpm dev
```

`pnpm dev` and `pnpm --filter back dev` run the back app with `NODE_ENV=development`, so an error response has the debug fields.

```bash
pnpm --filter back dev
```

```bash
pnpm --filter front dev
```

```bash
pnpm build
```

```bash
pnpm lint
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test app.controller
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter back dev:worker
```

```bash
pnpm --filter back start:worker
```

```bash
pnpm --filter back test:db
```

```bash
pnpm --filter back db:migrate --name <slug>
```

```bash
pnpm --filter back db:deploy
```

```bash
pnpm --filter back db:generate
```

```bash
pnpm --filter back db:seed
```

```bash
pnpm --filter front test
```

```bash
pnpm --filter front test:journey
```

```bash
pnpm security:check
```

```bash
pnpm test:scripts
```

```bash
pnpm helpers:check
```

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm test:docker
```

CI: `.github/workflows/ci.yml` runs the security check, the helpers check, the lint, the tests (the database tests with a `postgres:18` service), the build, `pnpm audit` and `gitleaks` for each pull request to `development` and `main`, and for each push to `main`. The job `docker` builds both images and runs `pnpm test:docker`. `strictDepBuilds` stops `pnpm install` when a new package has an install script that `pnpm-workspace.yaml` does not list.

`dev:worker` runs the worker with `NODE_ENV=development` in watch mode, `start:worker` runs the build of the worker. Both need `DATABASE_URL`: `dev:worker` reads `apps/back/.env`, `start:worker` reads only the shell. In watch mode, Ctrl+C can stop the worker before the line `Worker stopped`: the Nest CLI ends the process when it exits itself.

`test:db` runs the database tests against `DATABASE_URL` (the test database `houndex_test`) and stops when the variable is missing. `db:migrate` makes and applies a migration on the development database, `db:deploy` applies the migrations, `db:generate` makes the Prisma client again. `db:seed` builds the back app, pins the test site queries and writes the first version of the site filter catalogs; a second run changes nothing. The Prisma CLI reads `apps/back/.env` (README "Database").

`helpers:check` compares `docs/general-utility.md` with the code. `security:check` runs the static and config checks of `docs/security.md` §11. `pnpm install` takes only package versions that are one day old or more (`minimumReleaseAge`, SEC-06.3).

`test:journey` builds and starts the front app with `CSP_MODE=enforce` and runs the journey tests in Chromium. Run `pnpm --filter front exec playwright install chromium` one time first. `PW_CHROMIUM_PATH` can point to an installed Chromium.

`test:docker` starts the images `template-back` and `template-front` and checks the health route, the user, the env files and the stop. Build the images first (README "Docker"). The tests skip when `docker` is not installed.

### Environment variables

| Variable                | App   | Default                  | Use                                                                                                                                                                                                                       |
| ----------------------- | ----- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                  | back  | `3000`                   | The port of the back app.                                                                                                                                                                                                 |
| `DATABASE_URL`          | back  | no default               | The PostgreSQL URL (`postgresql://` or `postgres://`). The back app does not start with no value.                                                                                                                         |
| `DATABASE_POOL_MAX`     | back  | `5`                      | The most connections of the Prisma pool of one process, 1–20.                                                                                                                                                             |
| `CORS_ORIGIN`           | back  | `http://localhost:3001`  | The origin that CORS allows.                                                                                                                                                                                              |
| `APP_VERSION`           | back  | `unknown`                | The version of the deploy in `GET /health`, for example the git commit.                                                                                                                                                   |
| `LOG_FORMAT`            | back  | `text`                   | `json` writes each log entry as one JSON line for a log service.                                                                                                                                                          |
| `TRUST_PROXY`           | back  | `0`                      | The number of proxies in front of the back app. The rate limit then counts the client IP address.                                                                                                                         |
| `SCRAPER_SITES`         | back  | `djinni,dou,happymonday` | The enabled sites of the scraper, comma-separated. An empty value turns all sites off. A disabled site gets no worker and no new job. Give the back app the value of the worker.                                          |
| `CURRENCY_RATE_SOURCES` | back  | `nbu,frankfurter`        | The APIs of the currency rates, comma-separated: `nbu`, `frankfurter`. The first one is the main source, and the next ones are backups. Set it for the worker. A restart of the worker applies a new main source at once. |
| `DEV_ADMIN_TOKEN`       | back  | no value                 | The token of the admin session in development: 32–128 characters of `A-Z a-z 0-9 _ -`. Outside development, it has no effect (README "Admin endpoints in development").                                                   |
| `NEXT_PUBLIC_API_URL`   | front | `http://localhost:3000`  | The base URL of the API layer. The default is for `next dev` only: `next build` needs the variable.                                                                                                                       |
| `CSP_MODE`              | front | `report-only`            | `enforce` sends `Content-Security-Policy`. `report-only` sends `Content-Security-Policy-Report-Only`.                                                                                                                     |
| `DEMO_MODE`             | front | –                        | `true`: a person can start a demo session of a customer or of an admin, and the pages show demo data. With no value, no person has a session. Set no value in production (change `261222-0651`).                          |
| `NEXT_STANDALONE`       | front | no value                 | `true` makes the standalone output of `next build` for the front image. Only the front Dockerfile sets it.                                                                                                                |

The back app checks its variables at startup (`parseEnv()` of `apps/back/src/common/config/env.ts`). Add a new variable to its schema, to `apps/back/.env.example` and to `passThroughEnv` of the task `dev` in `turbo.json`. In development (`dev`, `dev:worker`), `loadEnvFile()` loads `apps/back/.env`, and a variable of the shell wins over the file. The other commands load no env file: the shell or the deploy sets the variables (change `261223-1016`).

The front app reads `apps/front/.env.local`. `apps/front/.env.example` shows the names. Add a new variable with no `NEXT_PUBLIC_` prefix to `passThroughEnv` in `turbo.json` too. `next.config.ts` checks the variables with `parseFrontEnv()` of `apps/front/src/lib/env.ts` for each command (change `261208-1523`). `next build` has no default for `NEXT_PUBLIC_API_URL`, and a wrong `CSP_MODE` stops each command.

## 9. Known issues

Write a bug here when you find it and no change fixes it yet. Remove the row when a change fixes it.

| Issue | Location |
| ----- | -------- |
| –     | –        |
