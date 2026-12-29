# OpenSpec in Houndex

This folder holds the specifications of Houndex: the back app and the front app. It uses a simplified OpenSpec process for one developer.

- `specs/` holds the current requirements of each capability. The archive (section 9) adds the requirements of each finished change.
- `changes/` holds the open changes. The `Description` section of each `proposal.md` tells what the change gives.
- Read [`project.md`](project.md) first. It describes the project, the folders and the conventions.
- Specifications are written in English and follow the writing rules in section 6.

## 1. Folder structure

```
openspec/
├── README.md              # This file: workflow, formats, writing rules, glossary, checklist
├── project.md             # Project context: product, stack, folders, conventions, commands
├── diagrams.md            # Rules for Mermaid diagrams in specs, designs and docs
├── specs/                 # Current truth for each capability (filled when a change is archived)
│   └── <capability>/spec.md   # Purpose + requirements
└── changes/
    ├── <id>-<slug>/       # One change = one function. Section 2 gives the ID.
    │   ├── proposal.md    # Status, type, description, what changes, impact, dependencies, validation result
    │   ├── design.md      # Technical decisions (only when necessary)
    │   ├── tasks.md       # Checklist: unit tests, then code, then checks
    │   └── specs/<capability>/spec.md   # Delta: ADDED / MODIFIED / REMOVED requirements
    └── archive/<id>-<slug>/  # Finished changes, with the same folder name
```

A **capability** is one area of system behavior, for example `user-auth` or `job-search`.
A **change** is one proposed modification. A change can touch more than one capability.
A **change ID** identifies one change. It is the date and time when the change is created (section 2).

## 2. Workflow

| Step | Action                                                                                    | Who                | Status after the step |
| ---- | ----------------------------------------------------------------------------------------- | ------------------ | --------------------- |
| 1    | Divide the feature into changes (plan).                                                   | Claude             | –                     |
| 2    | Write the change files. Do the validation pass (section 8).                               | Claude             | `Draft`               |
| 3    | Review the change files. Write comments. Claude edits the files.                          | Developer + Claude | `Reviewed`            |
| 4    | Write the unit tests for each scenario. Run them. They must fail for the expected reason. | Claude             | `Tested`              |
| 5    | Write the code. Run the tests and the build checks. They must pass.                       | Claude             | `Implemented`         |
| 6    | Archive the change (section 9).                                                           | Claude             | `Archived`            |

Do the changes in the order of their `Depends on` lines. When two changes do not depend on each other, do the change with the earlier ID first.

### Change ID

The ID of a change is the local date and time when you create the change: `YYMMDD-HHMM`, for example `261120-1432`. Two branches can create changes at the same time and get different IDs.

- Get the ID with `date +%y%m%d-%H%M` (Bash) or `Get-Date -Format yyMMdd-HHmm` (PowerShell).
- The folder name is `<id>-<slug>`, for example `261120-1432-job-search-form`. The slug is a short name in kebab case.
- When you create more than one change at one time, give them the next free minutes in the order of the plan: `261120-1432`, `261120-1433`, `261120-1434`.
- No other folder in `changes/` or `changes/archive/` can start with the same ID.
- Do not change an ID after you create the change. The archive keeps the folder name.

Refer to a change by its ID. A search for the ID finds the folder and all references.

| Place                      | Form                                                                            |
| -------------------------- | ------------------------------------------------------------------------------- |
| `Depends on`, `Implements` | `Depends on: 261120-1432 (<what this change uses>)`                             |
| Spec text, design, tasks   | change `261120-1432`                                                            |
| A range of changes         | the changes `261120-1432` to `261120-1435` (all IDs from the first to the last) |
| A file of a change         | `261120-1432-job-search-form/design.md` §1                                      |
| Commit message             | `feat(back): add the job search endpoint (openspec 261120-1432)`                |
| Code comment               | `(openspec change 261120-1432)`                                                 |

Git keeps the history of all edits. Do not make version copies of files.

## 3. Change files

### `proposal.md`

```markdown
# <id> — <Title>

Status: Draft | Reviewed | Tested | Implemented | Archived
Type: Feature | Bug fix | Feature, bug fix
Depends on: <change ids or "none">
Implements: <back change ids that this front change shows in the app> (front changes only)
Decisions: <decision ids, for example D1, D4. `design.md` gives them.>

## Description
<A feature explanation, a bug report, or both. See "Description rules".>

## What changes
- <One line for each change in behavior.>

## Impact
| Area | Items |
|---|---|
| Endpoints | ... |
| Files | ... |
| Database | ... |
| Front app | ... |

## Validation
- [x] <Checklist item from README section 8> — <short result>
```

### Description rules

The description tells the reader what is new or what is wrong. The reader must understand it with no other file and no knowledge of the history of the work.

Use the form that agrees with `Type`. A change with the type `Feature, bug fix` has the feature explanation first and the bug report after it.

**Feature explanation** (`Feature`):

- Write 1–5 sentences.
- Sentence 1 tells who can do what after the change, or what the system does.
- The next sentences tell the business need or the limit of the system today. One example is optional.

```markdown
## Description

A user can save a search and run it again later. The system keeps the keywords and the filters of the search.
Today the user must type the search again each time.
```

**Bug report** (`Bug fix`):

- Write one table row for each bug. Write a maximum of 2 short sentences in each cell.
- "Actual behavior" is the action and the wrong result, as a person or an API client sees it.
- "Expected behavior" is the correct result.
- "Risk" is High, Medium or Low.

```markdown
## Description

| # | Actual behavior | Expected behavior | Risk |
|---|---|---|---|
| 1 | A user opens the saved search of another user. The system shows the search. | The system returns `404 Not Found`. | High |
```

Do not write these items in the description:

| Item                                                                                                        | Where it goes                                          |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| How, when or by whom a problem was found. Who asked for the change. The text of a review or a conversation. | Nowhere. Git and the review comments hold the history. |
| The status history of the change, for example "reopened".                                                   | Nowhere. Git holds it.                                 |
| The code cause of a bug: a decorator, the order of methods, a query detail.                                 | `design.md`, when the fix needs it.                    |
| The solution.                                                                                               | `What changes`.                                        |
| Lists of files.                                                                                             | `Impact`.                                              |

Code names are correct in the description when the reader sees them: a route, a page, a dialog, an error code.

### `design.md`

Write a design only when a change has a technical decision: a new table, a migration, an algorithm, or a choice between options.
Give the decision and the reason. Do not list options that we do not use.
Do not write the history of a decision (who decided it, and when). Write the decision and its reason only.

Put the decisions in a table in `## 1. Decisions`, with an ID for each decision:

```markdown
## 1. Decisions

| ID | Decision | Reason |
|---|---|---|
| SR1 | <The decision.> | <The reason.> |
```

Use a short prefix for the IDs of one change or one group of changes, for example `SR` for "saved search". Write `Decisions: SR1–SR4 (`design.md` §1)` in `proposal.md`.

### `tasks.md`

A checklist in three groups:

1. **Unit tests (step 4):** one line for each test file.
2. **Code (step 5):** one line for each file or small group of files.
3. **Checks:** the commands that must pass.

At the end of the file, write the results: the tests that failed before the code and the reason, then the commands that passed after the code.

### `specs/<capability>/spec.md` (delta)

```markdown
# Delta for <capability>

## ADDED Requirements

### Requirement: <Short name>
The system SHALL <one behavior>.

#### Scenario: <Short name>
- **GIVEN** <start state>
- **WHEN** <one action>
- **THEN** <result>
- **AND** <more result>
```

### `specs/<capability>/spec.md` (current truth)

```markdown
# <capability>

## Purpose

<What the capability does and for whom. 1–3 sentences.>
<Optional: shared data of the examples.>

## Requirements

### Requirement: <Short name>
...
```

- The archive (section 9) makes and edits this file. Do not edit it in a change. Write a delta.
- The purpose is a feature explanation. Do not write change IDs or history in it.

## 4. Requirement and scenario rules

- Write one behavior for each requirement. Use **SHALL** or **SHALL NOT**.
- Give each requirement one or more scenarios.
- Give each scenario a **WHEN** and a **THEN**. **GIVEN** and **AND** are optional.
- Use a unique scenario name in each capability. The unit test uses this name (section 7).
- Give the HTTP method, the path and the HTTP status code when a scenario uses an endpoint.
- Do not give exact error message texts, unless the front app shows them.
- Write the paths as the back app serves them. When the back app gets a global prefix (for example `/api`), write the paths with it.

Rules for a screen (front changes):

- Write **WHEN** as one action of a person on the screen.
- Write **THEN** as what the screen shows, or as the request that the app sends.
- Give the method, the path and the body fields of each request that the app sends.
- Give a server response in **GIVEN** (for example "the server returns `409 Conflict`"). The unit test mocks it.
- Give the exact text of a message that the app owns.

## 5. Delta sections

| Section                    | Use                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `## ADDED Requirements`    | A new requirement.                                                                                |
| `## MODIFIED Requirements` | A changed requirement that already exists in `specs/`. Copy the full requirement, then change it. |
| `## REMOVED Requirements`  | A requirement that exists in `specs/` and must go. Give the reason.                               |

A change uses `MODIFIED` or `REMOVED` for a requirement in `specs/` or in an open change that comes before it (the order of section 2).
Use the requirement name exactly as it is in that file.

## 6. Writing rules (ASD-STE100 subset)

Use these rules for all text in `openspec/`.

| Rule                                                               | Example                                                                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Write procedural sentences of 20 words or fewer.                   | "Run the tests."                                                                                                    |
| Write descriptive sentences of 25 words or fewer.                  | "A saved search is a set of keywords and filters that a user can run again."                                        |
| Write one instruction in one sentence.                             | Not: "Add the DTO and register it and test it."                                                                     |
| Use the imperative for procedures.                                 | "Add the module to `app.module.ts`."                                                                                |
| Use the active voice.                                              | "The system creates a saved search." Not: "A saved search is created."                                              |
| Use the present tense.                                             | "The system returns 404." Not: "The system will return 404."                                                        |
| Use one word for one meaning. Use the glossary terms (section 10). | Always the same term for one thing, for example "vacancy", never "job posting" in one place and "offer" in another. |
| Use simple approved words.                                         | See the table below.                                                                                                |
| Use tables and lists for data.                                     | –                                                                                                                   |
| Code names are technical names. Write them in `code` style.        | `AppService`, `getHello`                                                                                            |

| Do not use          | Use           |
| ------------------- | ------------- |
| utilize             | use           |
| ensure              | make sure     |
| initiate, commence  | start         |
| terminate           | stop          |
| display (verb)      | show          |
| perform             | do            |
| prior to            | before        |
| in order to         | to            |
| via                 | through, with |
| should (for a rule) | SHALL / must  |

## 7. Test traceability

Each scenario has at least one unit test or one journey test.

```ts
describe('<Requirement name>', () => {
  it('<Scenario name>', () => { /* ... */ });
});
```

Use the exact names from the spec. Then a search for a scenario name finds its test.
Mark a scenario that only a journey test can check with `(journey)` after its name.

Test locations:

| Code                                   | Test runner                                                                                         | Test location                                                           |
| -------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Back module (`apps/back/src`)          | Vitest                                                                                              | Next to the code: `<name>.service.spec.ts`, `<name>.controller.spec.ts` |
| Back end-to-end (HTTP)                 | Vitest + supertest (`vitest.config.e2e.ts`)                                                         | `apps/back/test/<name>.e2e-spec.ts`                                     |
| Front code (`apps/front/src`)          | Vitest, environment `node` (`apps/front/vitest.config.ts`). React code: `jsdom` and Testing Library | Next to the code: `<name>.spec.ts`, `<name>.spec.tsx`                   |
| Shared package (`packages/shared/src`) | Vitest, environment `node` (`packages/shared/vitest.config.ts`)                                     | Next to the code: `<topic>.spec.ts`                                     |
| Journey (browser)                      | Playwright (`apps/front/playwright.config.ts`)                                                      | `apps/front/journey/<name>.journey.ts`                                  |

## 8. Validation checklist

Do this pass at the end of step 2. Write the result in the `Validation` section of each `proposal.md`.

1. Each requirement has one or more scenarios. Each scenario has WHEN and THEN.
2. Each file, function, endpoint, table, component and route in the change exists in the code, or the change marks it as NEW.
3. No two changes modify the same requirement in conflicting ways.
4. Each decision of `design.md` §1 is in one or more requirements or tasks.
5. A unit test can check each scenario, or the scenario has the `(journey)` mark.
6. Each migration folder has `migration.sql` (up) of `prisma migrate dev` and `down.sql` (rollback) of `prisma migrate diff`. The last line of `down.sql` deletes the row of the migration from `_prisma_migrations`. The table `_prisma_migrations` makes sure that Prisma applies a migration one time only. A change with no database change has no migration (change `261217-1318`, DB8). A migration also works with the code of the version before it, because a rollback does not undo it: delete or rename a column one release after the code stops using it (change `261226-1422`, RS4).
7. The text follows the writing rules in section 6.
8. The description follows the description rules in section 3: a feature explanation, a bug report, or both, with no history of the work.
9. The change ID is unique in `changes/` and `changes/archive/` (section 2). Check it again after a merge of two branches.
10. Each diagram follows [`diagrams.md`](diagrams.md).
11. Each new endpoint, Server Action and page with data has the security scenarios of `docs/security.md` (SEC-00.1).
12. The change uses a helper of `docs/general-utility.md` where one fits. Each new helper has a task that adds its row to that page.

## 9. Archive procedure

Do these steps when a change has the status `Implemented`.

1. For each delta in `changes/<id>/specs/<capability>/spec.md`:
   - When `specs/<capability>/spec.md` does not exist, make it with the title, `## Purpose` and `## Requirements` (section 3).
   - Copy each `ADDED` requirement into `specs/<capability>/spec.md`.
   - Replace each `MODIFIED` requirement in `specs/<capability>/spec.md`.
   - Delete each `REMOVED` requirement from `specs/<capability>/spec.md`.
   - Copy the shared example data of the delta (text before `## ADDED`) into `## Purpose`.
   - Update `## Purpose` when the change gives the capability a new aim.
2. Set the status in `proposal.md` to `Archived`.
3. Move the folder to `changes/archive/`. Do not change the folder name `<id>-<slug>`.

## 10. Glossary

Add a term here when a change uses it for the first time. Write `(NEW in change <id>)` at the end of its meaning. Then use the term with this one meaning in all files.

| Term                        | Meaning                                                                                                                                                                                                                                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Back app**                | The NestJS app: `apps/back`.                                                                                                                                                                                                                                               |
| **Front app**               | The Next.js app: `apps/front`.                                                                                                                                                                                                                                             |
| **Client**                  | The program that sends a request to the back app, for example the front app. (NEW in change `261124-0853`)                                                                                                                                                                 |
| **Customer**                | The person who uses the front app. (NEW in change `261124-0853`)                                                                                                                                                                                                           |
| **Development**             | The back app runs with `NODE_ENV=development`. Each other value, and no value, is "outside development". (NEW in change `261124-0853`)                                                                                                                                     |
| **Error code**              | A key of `ERROR_TABLE` in `@repo/shared`, for example `RESOURCE_NOT_FOUND`. It tells the client the reason of an error. Each code has a status, a default message and a retry flag. (NEW in change `261124-0853`)                                                          |
| **Default message**         | The message of an error code in `ERROR_TABLE`, for the customer. (NEW in change `261124-0853`)                                                                                                                                                                             |
| **AppError**                | The plain object that describes one error in the apps: code, status, message, details, cause. Its type is `AppError` of `@repo/shared`. `toAppError()` makes it. (NEW in change `261124-0853`)                                                                             |
| **Error handler**           | An object with `canHandle()` and `handle()` that converts one error type for `toAppError()`. (NEW in change `261124-0853`)                                                                                                                                                 |
| **Business error**          | An error that the code throws on purpose with `CustomException`. It has an error code, and its status comes from `ERROR_TABLE`. (NEW in change `261124-0853`)                                                                                                              |
| **Unexpected error**        | A thrown value that only the last two error handlers know: an `Error`, for example a `TypeError`, or a value that is not an `Error`. Its code is `INTERNAL_SERVER_ERROR`. (NEW in change `261124-0853`)                                                                    |
| **Wrapper error**           | An `AggregateError` or a `SuppressedError`: an error that holds inner errors. (NEW in change `261124-0853`)                                                                                                                                                                |
| **Error response**          | The JSON body that the back app sends for a request that ends with an exception. Its type is `ErrorResponse` of `@repo/shared`. (NEW in change `261126-1154`)                                                                                                              |
| **Debug fields**            | `metadata.debug` of the error response: `exceptionType`, `stackTrace` and `cause`. Only development sends them. (NEW in change `261126-1154`)                                                                                                                              |
| **Global exception filter** | `AllExceptionsFilter`: the one NestJS filter that catches each exception of the back app and sends the error response. (NEW in change `261126-1154`)                                                                                                                       |
| **Success response**        | The JSON body `{ success: true, data, statusCode }` of a request that ends with no exception. Its type is `SuccessResponse` of `@repo/shared`. (NEW in change `261126-1155`)                                                                                               |
| **API layer**               | The front code in `apps/front/src/lib/api/` that sends each request to the back app. It gives the data of the success response, or throws an `ApiError`. (NEW in change `261201-1412`)                                                                                     |
| **Call**                    | One use of `api.get()`, `api.post()`, `api.put()`, `api.patch()` or `api.delete()`. A call has one or more attempts. (NEW in change `261201-1412`)                                                                                                                         |
| **Attempt**                 | One send of the request of a call with `fetch`. Each attempt has its own time limit. (NEW in change `261201-1412`)                                                                                                                                                         |
| **API response**            | A response with a JSON body that has the field `success`: a success response or an error response. (NEW in change `261201-1412`)                                                                                                                                           |
| **ApiError**                | The error that the API layer throws for each failed call. It is an `Error` and an `AppError`. Its status is 0 when no response came. (NEW in change `261201-1412`)                                                                                                         |
| **Network error**           | A failed attempt with no response: no internet, a stopped back app or a CORS block. Its code is `NETWORK_ERROR`. (NEW in change `261201-1412`)                                                                                                                             |
| **Cancel**                  | The caller aborts the signal of a call. The call rejects with `AbortError`, with no log and no retry. (NEW in change `261201-1412`)                                                                                                                                        |
| **Retry**                   | One more attempt of a call after a retryable error. (NEW in change `261201-1414`)                                                                                                                                                                                          |
| **Retryable error**         | An `ApiError` with `retryable: true`. The flag comes from `ERROR_TABLE`. (NEW in change `261201-1414`)                                                                                                                                                                     |
| **Query**                   | Data that React Query loads with a `queryFn` and keeps in its cache under a query key. (NEW in change `261201-1415`)                                                                                                                                                       |
| **Query key**               | The array that names a query: the feature name, then the parameters, for example `['vacancies', { page: 2 }]`. (NEW in change `261201-1415`)                                                                                                                               |
| **Query client**            | The `QueryClient` object of React Query that holds the cache of the queries. (NEW in change `261201-1415`)                                                                                                                                                                 |
| **Expected error**          | An error that can happen when the code is correct, for example no internet, a validation error or `404`. The code catches it and shows a message. (NEW in change `261203-1041`)                                                                                            |
| **Uncaught error**          | An error that no code catches. A global listener or an error screen gets it. It is usually a bug. (NEW in change `261203-1041`)                                                                                                                                            |
| **Catch point**             | A place in the front code that gets errors and gives them to the log, for example the API layer or `error.tsx`. (NEW in change `261203-1041`)                                                                                                                              |
| **Client error report**     | The plain object that `reportClientError()` makes for one front error: source, name, message, page path and time. (NEW in change `261203-1041`)                                                                                                                            |
| **Error screen**            | The screen that shows when a page or the root layout cannot render: `error.tsx` or `global-error.tsx`. (NEW in change `261203-1042`)                                                                                                                                       |
| **Error block**             | The part of a page that shows the message of an error, and "Try again", in place of data that did not load. (NEW in change `261203-1043`)                                                                                                                                  |
| **Connection status**       | `online`, `offline` (the browser has no network) or `server-unreachable` (the back app does not answer). (NEW in change `261203-1044`)                                                                                                                                     |
| **DTO**                     | A class that declares the fields of a body, a query or route parameters, with `class-validator` decorators. (NEW in change `261207-1136`)                                                                                                                                  |
| **Session user**            | The user that the session verifier finds for a request: `{ id, roles }`. (NEW in change `261207-1137`)                                                                                                                                                                     |
| **Public route**            | A route with `@Public()`. It needs no session. (NEW in change `261207-1137`)                                                                                                                                                                                               |
| **Cross-site request**      | A request that the browser sends from a page of another site. The browser marks it with `Sec-Fetch-Site: cross-site`. (NEW in change `261207-1138`)                                                                                                                        |
| **Outbound request**        | A request that the back app sends to another server, for example a job platform. (NEW in change `261207-1140`)                                                                                                                                                             |
| **Allowed host**            | A host in `ALLOWED_HOSTS`. The back app sends outbound requests only to it. (NEW in change `261207-1140`)                                                                                                                                                                  |
| **Private address**         | An IP address of a local or internal network, in the ranges of change `261207-1140`. (NEW in change `261207-1140`)                                                                                                                                                         |
| **Nonce**                   | A random value that the front app makes for each page response. The browser runs only the scripts with it. (NEW in change `261207-1142`)                                                                                                                                   |
| **Journey test**            | A test in a real browser with Playwright. (NEW in change `261207-1142`)                                                                                                                                                                                                    |
| **Outside data**            | Data that does not come from the code of this repository: request input, pages and APIs of job platforms. (NEW in change `261207-1143`)                                                                                                                                    |
| **Finding**                 | One match of a security check: rule ID, file, line and text. It is an error or a review hit. (NEW in change `261207-1144`)                                                                                                                                                 |
| **Helper**                  | A small function that knows no feature, for example `safeHttpUrl()`. `docs/general-utility.md` lists each helper in a row. (NEW in change `261207-1427`)                                                                                                                   |
| **LTS line**                | A Node.js major version with long-term support, for example Node.js 26. It gets security fixes until its end of life. (NEW in change `261208-1414`)                                                                                                                        |
| **Graceful shutdown**       | The stop of the back app after `SIGTERM` or `SIGINT`: it refuses new connections, sends the responses of the running requests, runs the shutdown hooks and stops. (NEW in change `261208-1518`)                                                                            |
| **Health route**            | `GET /health`: the public route that a host calls to check that the back app runs. (NEW in change `261208-1519`)                                                                                                                                                           |
| **Trusted proxy**           | A proxy or a load balancer in front of the back app. `TRUST_PROXY` gives their number. (NEW in change `261208-1520`)                                                                                                                                                       |
| **Request ID**              | The ID of one request to the back app. The header `X-Request-Id`, the error log line and the error response have it. (NEW in change `261208-1521`)                                                                                                                         |
| **Log format**              | `text` or `json`: the form of each log entry of the back app. `LOG_FORMAT` sets it. (NEW in change `261208-1522`)                                                                                                                                                          |
| **Update pull request**     | A pull request of Dependabot with new versions of packages, actions or base images. (NEW in change `261208-1524`)                                                                                                                                                          |
| **Container image**         | A file system and a start command that Docker builds from a Dockerfile and runs as a container. (NEW in change `261208-1526`)                                                                                                                                              |
| **Database client**         | `PrismaService`: the one Prisma client of a process. It sends the queries of the back app and the worker to PostgreSQL. (NEW in change `261217-1318`)                                                                                                                      |
| **Migration**               | A folder in `apps/back/prisma/migrations/` with `migration.sql` (up) and `down.sql` (rollback). It changes the tables of the database. (NEW in change `261217-1318`)                                                                                                       |
| **Database test**           | A test in `apps/back/test/*.db-spec.ts` that sends queries to a real PostgreSQL: the test database `houndex_test`. `test:db` runs it. (NEW in change `261217-1318`)                                                                                                        |
| **Worker**                  | The second process of the back app: `apps/back/src/worker.ts`. It runs the jobs and has no HTTP server. (NEW in change `261217-1319`)                                                                                                                                      |
| **Job**                     | One piece of background work in a queue, with its data. The worker runs it, and the queue retries it after an error. (NEW in change `261217-1319`)                                                                                                                         |
| **Queue**                   | A named list of jobs in the schema `pgboss` of PostgreSQL, with its options: policy, retries, time limit. (NEW in change `261217-1319`)                                                                                                                                    |
| **Job handler**             | A class that implements `JobHandler`: the queue name, the queue options, an optional schedule and `handle()`. The list of `worker.module.ts` holds each one. (NEW in change `261217-1319`)                                                                                 |
| **Site query**              | One search of one site: the site, a normalized keyword and the normalized filters of that site. Equal site queries of different users are one row of `site_query`. (NEW in change `261217-1324`)                                                                           |
| **Pinned site query**       | A site query with `pinned: true`. The seed script pins the test site queries. (NEW in change `261217-1324`)                                                                                                                                                                |
| **Active site query**       | A site query that the scraper runs in each cycle: it is pinned, or a search request has an active link to it. (NEW in change `261217-1324`, changed in `261223-0914`)                                                                                                      |
| **Cycle**                   | One start of the scraper, at 10:00 or 18:00 Kyiv time or by the admin: one `scrape_cycle` row with a deadline, and one site job for each enabled site. (NEW in change `261217-1325`)                                                                                       |
| **Due cycle**               | The latest scheduled cycle with a deadline in the past. `GET /health/scrape` checks it. (NEW in change `261229-1510`)                                                                                                                                                      |
| **Site job**                | A job in the queue of one site, `scrape-site-<site>`. A cycle job runs the active site queries of the site; a query job runs one site query. (NEW in change `261217-1325`)                                                                                                 |
| **Query job**               | A site job for one new site query, apart from the cycles. (NEW in change `261217-1325`)                                                                                                                                                                                    |
| **Run**                     | One try of a site job: one `scrape_run` row with the status, the progress, the totals and the heartbeat. A retry of the job makes a new run. (NEW in change `261217-1325`)                                                                                                 |
| **Checkpoint**              | The write after a done site query, in one transaction: its `scrape_run_query` row, the progress of the run and `last_scraped_at`. A retry starts after the last checkpoint. (NEW in change `261217-1325`)                                                                  |
| **Scrape error**            | An error of a request of the scraper: a `ScrapeError` with a kind, for example `network`, `overload` or `block`. The run log saves the kind. (NEW in change `261217-1330`)                                                                                                 |
| **Block**                   | A response that shows that a site refuses the scraper: status `403`, a challenge page, a login page or the block sign of the adapter. The scraper never retries a block. (NEW in change `261217-1330`)                                                                     |
| **Retry budget**            | The number of retries that one run of a site job can make in all: 20. (NEW in change `261217-1330`)                                                                                                                                                                        |
| **Pace**                    | The extra delay before each request of a run after an overload: 2 seconds, then double after each next overload, at most 30 seconds. (NEW in change `261217-1330`)                                                                                                         |
| **Snapshot**                | A saved response of a block or a layout change in `scrape_snapshot`: the URL, the status, the headers with no cookies and the gzipped body. (NEW in change `261217-1330`)                                                                                                  |
| **Saved page**              | A file with one response of a site, in `apps/back/scraped-pages/`. Only development makes it, with `SCRAPER_SAVE_PAGES=true`. (NEW in change `261223-1517`)                                                                                                                |
| **Site adapter**            | The code of one site for the scrape engine: a class that implements `SiteAdapter`. It builds the requests, reads the pages and gives posting drafts. (NEW in change `261217-1331`)                                                                                         |
| **Posting draft**           | One vacancy of a site in the common shape: a `PostingDraft` that passed `postingDraftSchema`. The engine gives it to the vacancy sink. (NEW in change `261217-1331`)                                                                                                       |
| **Stop rule**               | A rule that ends the page loop of a site query after a page: no next page, old cards only, unchanged cards only, or a next page that the loop read before. (NEW in change `261217-1331`)                                                                                   |
| **Vacancy page**            | The page of one vacancy on a site. The engine reads it only for a card that the sink names and only when the adapter has `detail`. (NEW in change `261217-1331`)                                                                                                           |
| **Feed mode**               | The mode of a site with a feed and no keyword search: `prepare()` reads the feed one time in a run, and each site query matches the postings locally. (NEW in change `261217-1331`)                                                                                        |
| **Posting**                 | One vacancy of one site: one `vacancy_posting` row with the key (`site`, `external_id`). A site that shows the vacancy again updates the same row. (NEW in change `261217-1337`)                                                                                           |
| **Canonical vacancy**       | One `vacancy` row: the vacancy that one or more postings show. (NEW in change `261217-1337`)                                                                                                                                                                               |
| **Posting match**           | One `posting_match` row: a site query found a posting. (NEW in change `261217-1337`)                                                                                                                                                                                       |
| **Content hash**            | The SHA-256 of the fields of a posting that a user reads: the title, the company, the salary, the cities and the description. A different hash makes the posting `changed`. (NEW in change `261217-1337`)                                                                  |
| **Dedup key**               | The key of a new posting from its normalized company and title: `named:<company>\|<title>`, or `anon:<title>\|<Kyiv date>` with no company. A new posting links to a canonical vacancy of the same key that someone saw in the last 14 days. (NEW in change `261217-1354`) |
| **Alert event**             | One event of the worker that needs a person, for example `site.blocked`: the type, the level (`critical` or `warning`), the site, the cycle, the run and flat details with no private data. `ALERT_PORT.send()` gets it. (NEW in change `261217-1355`)                     |
| **Alert email**             | One email to the developer with the alert events that have no `sent_at`. `AlertEmailJob` sends it every 5 minutes. (NEW in change `261229-1509`)                                                                                                                           |
| **Alert outbox**            | The table `alert_event`: one row for each dedup key of an alert event, with `sent_at` `null` until the alert email sends it. `OutboxAlertService` writes the row and one log line. (NEW in change `261217-1355`)                                                           |
| **Stale run**               | A run with the status `running` that stopped sending signs of life: its `heartbeat_at` is older than 180 s, or its `started_at` is older than 7200 s. The state is computed on read. (NEW in change `261217-1357`)                                                         |
| **Fresh vacancy**           | A posting whose update date on the site, or else its publication date, is less than `FRESH_DAYS` (14) days old. Freshness is computed on read: `isFreshPosting()` in code, `freshPostingSql()` in SQL. (NEW in change `261217-1358`)                                       |
| **Public page**             | A page of the front app that opens with no session, for example `/`. (NEW in change `261222-0651`)                                                                                                                                                                         |
| **Protected page**          | A page of the front app that needs a session. An **admin page** also needs the role `admin`. `ROUTE_ACCESS` gives the access level of each page. (NEW in change `261222-0651`)                                                                                             |
| **Session**                 | The object of `getSession()` of the front app: the ID, the name, the email and the roles of the person who signed in, from `GET /me` of the back app. It is `null` for a person who did not sign in. (NEW in change `261222-0651`)                                         |
| **Guard**                   | A function that a protected page calls first: `requireSession()` or `requireAdmin()`. It gives the session, or stops the page. The guards of the back app are NestJS guards. (NEW in change `261222-0651`)                                                                 |
| **Session cookie**          | The cookie `__Host-session` of the front app. The browser sends it to the front app and to the back app. (NEW in change `261223-1514`)                                                                                                                                     |
| **Development session**     | The session that a developer starts with the button `Continue as the developer`. The session cookie then has the value of `DEV_ADMIN_TOKEN`. (NEW in change `261223-1514`)                                                                                                 |
| **Mock back app**           | `createMockBackApp()`: the answers of the back app from data in memory, for the unit tests and the journey tests of the front app. (NEW in change `261223-1514`)                                                                                                           |
| **Demo store**              | The object in the memory of the browser with the demo data of the notifications and the agent tokens, and the changes of the person. A page reload makes a new one. (NEW in change `261222-0653`)                                                                          |
| **Data function**           | A front function in `<feature>.api.ts` that gives data to the components or changes it. It calls the API layer, or reads the demo store when the back app has no endpoint. (NEW in change `261222-0653`)                                                                   |
| **Search request**          | The search of one customer: 1–10 keywords, excluded words, a minimum salary and site filters. The back app divides it into site queries. (NEW in change `261222-0653`, changed in `261223-0914`)                                                                           |
| **Feed**                    | The page `/vacancies`: the list of the vacancies that fit the search requests of the customer. (NEW in change `261222-0654`)                                                                                                                                               |
| **Vacancy status**          | The status of a vacancy for one customer: `new`, `viewed`, `applied`, `hr_interview`, `test_task`, `tech_interview`, `c_level_interview`, `offer`, `rejected` or `not_interested`. (NEW in change `261222-0654`)                                                           |
| **Closed vacancy**          | A vacancy that no site shows now. It is not in the feed. (NEW in change `261222-0654`)                                                                                                                                                                                     |
| **Application**             | A vacancy with the status `applied`, `hr_interview`, `test_task`, `tech_interview`, `c_level_interview`, `offer` or `rejected`. (NEW in change `261222-0656`)                                                                                                              |
| **Digest**                  | The message with the new vacancies that Houndex sends to a customer in Telegram or by email, by email 1 time a day at most. (NEW in change `261222-0657`)                                                                                                                  |
| **Notification settings**   | The choices of one customer for the digest: one `notification_setting` row. (NEW in change `261226-1414`)                                                                                                                                                                  |
| **Agent token**             | A secret text that lets an AI agent read the vacancies of one customer. (NEW in change `261222-0657`)                                                                                                                                                                      |
| **CTA**                     | Call to action: the button or link for the one main action of a screen or a block, with a paw print before its label. (NEW in change `261222-1403`)                                                                                                                        |
| **Development admin**       | The admin session that `DEV_ADMIN_TOKEN` gives to a request in development, and its account `Developer`. No customer has its user ID. (NEW in change `261223-1259`)                                                                                                        |
| **Account**                 | The data of one customer in `app_user`: the email, the name and the roles. (NEW in change `261223-0911`)                                                                                                                                                                   |
| **Identity**                | The account of a customer at a sign-in provider, for example Google: one `user_identity` row with the provider and the ID of the person there. It finds the customer at each sign-in. (NEW in change `261223-0911`)                                                        |
| **Manual cycle**            | A cycle that the admin starts with `POST /admin/scrape-cycles`. Its `slot` is the start of the minute. (NEW in change `261223-1300`)                                                                                                                                       |
| **Open job**                | A job in a queue with the state `created`, `retry` or `active`: it waits, gets a retry or runs. (NEW in change `261223-1300`)                                                                                                                                              |
| **Site filter**             | One search filter of a site, for example "Experience" of Djinni. It has a stable name and options for Houndex, and a site key for the site. (NEW in change `261223-0912`)                                                                                                  |
| **Site filter catalog**     | The list of the site filters of one site as JSON: one `site_filter_catalog` row for each version. The active catalog is the newest version with a correct JSON. (NEW in change `261223-0912`)                                                                              |
| **Site key**                | The query parameter of a site and its value for a site filter, for example `exp_level=2y`. An admin changes it when the site changes. (NEW in change `261223-0912`)                                                                                                        |
| **Retired filter**          | A site filter or an option with `retired: true`: the site does not have it now. The catalog keeps its name, a customer cannot choose it, and the scraper sends no site key for it. (NEW in change `261223-0912`)                                                           |
| **Site parameter**          | One query parameter of a site and its value that the scraper adds to a search URL, for example `exp_level=2y`. `toSiteParams()` makes it from a site filter and the active catalog. (NEW in change `261223-0913`)                                                          |
| **Search request link**     | The use of one site query by one search request, with the site parameters of that time: one `search_request_site_query` row. An active link has no `ended_at`. (NEW in change `261223-0914`)                                                                               |
| **Ended link**              | A search request link with an `ended_at`: the search request does not use the site query now. It stays as the history. (NEW in change `261223-0914`)                                                                                                                       |
| **Search progress**         | The state of the search on one site for the search requests of a customer: `searching`, `done` or `failed`, with the number of the done site queries. (NEW in change `261223-1516`)                                                                                        |
| **Fresh site query**        | A site query with a `last_scraped_at` of less than 16 hours ago. It has the data of the last cycle, so a new search request starts no query job for it. (NEW in change `261223-1516`)                                                                                      |
| **Currency rate**           | The USD value of 1 unit of `USD`, `EUR` or `UAH`: one `currency_rate` row. The worker computes it each day from the rates of a currency source. (NEW in change `261223-0915`, changed in `261223-1521`)                                                                    |
| **Currency source**         | One API of currency rates, with an ID, for example `nbu` (the National Bank of Ukraine). Its class implements `CurrencyRateSource`. (NEW in change `261223-1521`)                                                                                                          |
| **Main source**             | The first currency source of `CURRENCY_RATE_SOURCES`. The worker reads it first. (NEW in change `261223-1521`)                                                                                                                                                             |
| **Backup source**           | A currency source after the main source in `CURRENCY_RATE_SOURCES`. The worker reads it when the sources before it fail. (NEW in change `261223-1521`)                                                                                                                     |
| **Status event**            | One change of the status of a vacancy by a customer: one `user_vacancy_event` row with the new status and the time. (NEW in change `261223-0916`)                                                                                                                          |
| **Vacancy access**          | The right of a customer to open a vacancy: the customer has a status for it, or a site query of their search requests found it. An ended link counts for the postings of before its end. (NEW in change `261223-0916`)                                                     |
| **Main posting**            | The posting that gives the text, the salary and the dates of a vacancy: active first, then with a salary, then the latest publication date, then the lowest ID. (NEW in change `261223-0917`)                                                                              |
| **Account menu**            | The panel of the button `Account` in the header: the name and the email of the person, `Settings` and `Sign out`, and `Scrape status` for an admin. (NEW in change `261223-1352`)                                                                                          |
| **Template card**           | A vacancy card of the home page with field names in brackets in place of data, for example `[Vacancy title]`. (NEW in change `261223-1353`)                                                                                                                                |
| **Carousel**                | A loop of cards that moves by one card with an arrow or a swipe. The screen cuts the first and the last visible card. (NEW in change `261223-1353`)                                                                                                                        |
| **Server containers**       | The containers of `deploy/compose.yaml` on the server: the front app, the back app, the worker, Caddy and `cloudflared`. (NEW in change `261226-1420`)                                                                                                                     |
| **Published image**         | A container image of a commit of `main` in the GitHub Container Registry, with the commit SHA as its tag. (NEW in change `261226-1421`)                                                                                                                                    |
| **Release**                 | The start of one commit of `main` on the server: images, database copy, migrations, containers, version check. A release of an older commit is a **rollback**. (NEW in change `261226-1422`)                                                                               |
| **Gate script**             | `gate.sh`: the only command that the SSH key of GitHub can start on the server. It checks the commit and starts the release. (NEW in change `261226-1422`)                                                                                                                 |
| **Database copy**           | A file of `pg_dump` in `/srv/houndex/backups/`. Each release makes one before the migrations. (NEW in change `261226-1422`)                                                                                                                                                |
| **Email message**           | One finished email: the sender, the address, the subject, the HTML and the plain text. (NEW in change `261226-1413`)                                                                                                                                                       |
| **Email error**             | A failed send of an email: an `EmailError` with the kind `temporary`, `quota`, `refused` or `message`. (NEW in change `261226-1413`)                                                                                                                                       |
| **Digest period**           | The time from the end of the last sent digest, or from the time when the customer turned the digest on, to 5 minutes before the run. (NEW in change `261226-1415`)                                                                                                         |
| **First find**              | The first time that a link of a search request of the customer found a vacancy. (NEW in change `261226-1415`)                                                                                                                                                              |
| **Unsubscribe token**       | The ID of a digest in the links of its email. It can only turn the digest off. (NEW in change `261226-1416`)                                                                                                                                                               |
| **Webhook**                 | A route that another service calls when something happens there, for example `POST /webhooks/resend`. (NEW in change `261226-1417`)                                                                                                                                        |
| **Stopped email**           | The email service cannot send to the address of a customer: `email_stop_reason` has a value. (NEW in change `261226-1417`)                                                                                                                                                 |
