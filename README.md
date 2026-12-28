# Job Search Automation Tool

Job Search Automation Tool keeps people informed about the latest vacancies on different job aggregator platforms.
It saves information about companies and HR contacts, and it helps to find people on LinkedIn.

## 🚀 Technologies

- **[pnpm](https://pnpm.io/) workspaces + [Turborepo](https://turborepo.com/)** — monorepo and task runner.
- **[TypeScript](https://www.typescriptlang.org/)** — strict mode in all apps.
- **[Next.js](https://nextjs.org/) 16 + [React](https://react.dev/) 19** — front app (App Router).
- **[Tailwind CSS](https://tailwindcss.com/) 4** — styles of the front app.
- **[NestJS](https://docs.nestjs.com/) 12** — back app (API).
- **[PostgreSQL](https://www.postgresql.org/) 18 + [Prisma](https://www.prisma.io/) 7** — database and database client of the back app.
- **[Vitest](https://vitest.dev/) + [supertest](https://github.com/ladjs/supertest)** — unit and end-to-end tests of the back app.
- **[oxlint](https://oxc.rs/docs/guide/usage/linter.html), [ESLint](https://eslint.org/), [Prettier](https://prettier.io/)** — lint and format.

---

## 📂 Project Structure

| App    | Path              | Stack                                             | Dev URL               |
| ------ | ----------------- | ------------------------------------------------- | --------------------- |
| front  | `apps/front`      | Next.js + TypeScript + Tailwind CSS               | http://localhost:3001 |
| back   | `apps/back`       | NestJS + TypeScript                               | http://localhost:3000 |
| shared | `packages/shared` | TypeScript types and error codes (`@repo/shared`) | –                     |

```text
spec-driven-project-template/
├── apps/
│   ├── back/             # NestJS application (API)
│   └── front/            # Next.js application (UI)
├── packages/
│   └── shared/           # @repo/shared: types and error codes used by back and front
├── openspec/             # Specifications (spec-driven development)
│   ├── README.md         # The workflow: statuses, file templates, rules
│   ├── project.md        # Project context for specs and code
│   ├── specs/            # Current requirements of each capability
│   └── changes/          # Open changes; finished ones go to changes/archive/
├── docs/                 # Developer docs (see "Docs" below)
├── CLAUDE.md             # Guide for Claude Code
└── turbo.json            # Turborepo tasks
```

### Shared interfaces

`packages/shared` (`@repo/shared`) holds the TypeScript interfaces that both apps use, for example the shape of an API response. It also holds the error codes (`ERROR_TABLE`, `ErrorCodes`) and `HTTP_STATUS_MESSAGES`.

1. Add a file, for example `packages/shared/src/vacancy.ts`:

```ts
export interface Vacancy {
  id: string;
  title: string;
  company: string;
}
```

2. Export it from `packages/shared/src/index.ts` (keep the `.js` extension):

```ts
export type { Vacancy } from './vacancy.js';
```

3. Import it in the back app or the front app:

```ts
import type { Vacancy } from '@repo/shared';
```

`pnpm dev` and `pnpm build` compile the package to `dist/` first, so the apps see the new type. The IDE reads `src/` through the export condition `@repo/source`, so a new type shows in the IDE with no build. The rules are in [`openspec/project.md`](openspec/project.md) §3.

---

## 📐 Spec-Driven Development (SDD)

Each feature starts as a specification, not as code. The workflow is in [`openspec/README.md`](openspec/README.md).

1. The feature is split into changes. Each change is a folder `openspec/changes/<YYMMDD-HHMM>-<slug>/` with
   `proposal.md` (what and why), `tasks.md` (tests, then code, then checks), an optional `design.md`
   (technical decisions) and spec deltas (requirements with GIVEN / WHEN / THEN scenarios).
2. The developer reviews the change. Nothing is built while the status is `Draft`.
3. Unit tests come first and use the requirement and scenario names of the spec. They must fail before the code.
4. The code makes the tests pass.
5. The finished change is archived: its requirements go into `openspec/specs/`, the current truth of the system.

Status flow: `Draft` → `Reviewed` → `Tested` → `Implemented` → `Archived`.

---

## 📚 Docs

| File                                                                 | Content                                                                                                                                                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`docs/backend-error-handling.md`](docs/backend-error-handling.md)   | How the back app handles errors. Done (changes `261124-0853`, `261126-1154` to `261126-1156`).                                                                                       |
| [`docs/api-layer-client.md`](docs/api-layer-client.md)               | The API layer of the front app: fetch client, log, retry, React Query. Implemented (changes `261201-1412` to `261201-1415`).                                                         |
| [`docs/frontend-error-handling.md`](docs/frontend-error-handling.md) | How the front app catches, logs and shows errors, the rules for new features and the decisions for later.                                                                            |
| [`docs/design-system/README.md`](docs/design-system/README.md)       | The design template of the front app: tokens, voice and visual rules, components, paw prints, dog pictures.                                                                          |
| [`docs/security.md`](docs/security.md)                               | The security rules of this repository: what each rule asks, why, and how it is checked. Start here for security.                                                                     |
| [`docs/claude-code-tools-setup.md`](docs/claude-code-tools-setup.md) | The Claude Code tools of this repository.                                                                                                                                            |
| [`docs/scraper-architecture.md`](docs/scraper-architecture.md)       | Architecture of the vacancy scrapers: terms, rules, decisions, sites, worker and jobs, tables, deduplication, errors, alerts, integration rules, future work.                        |
| [`docs/user-data-architecture.md`](docs/user-data-architecture.md)   | The tables of the customers, the site filters and the endpoints that use them: schemas, decisions and data flow.                                                                     |
| [`docs/auth-architecture.md`](docs/auth-architecture.md)             | Plan of the sign-in: Google, email and password with a code by email, sessions, password restore and reset, authorization, common security problems and their solutions. For review. |
| [`docs/server-setup.md`](docs/server-setup.md)                       | The production server: users, Docker, PostgreSQL, firewall, SSH and the open items.                                                                                                  |
| [`docs/deployment.md`](docs/deployment.md)                           | How a merge into `main` gets to the server: release, containers, first setup, rollback.                                                                                              |
| [`docs/domain-and-email-setup.md`](docs/domain-and-email-setup.md)   | How the domain `houndex.online` and its email work: DNS, incoming and outgoing email, site protection, secrets.                                                                      |
| [`docs/mailer-architecture.md`](docs/mailer-architecture.md)         | How Houndex sends emails: the daily digest, errors and retries, unsubscribe, tables, tests, how to add another email. Built, not in production yet.                                  |
| [`docs/houndex-bot.md`](docs/houndex-bot.md)                         | The page of the scraper bot for site owners: what it reads, how fast, and how to ask it to stop. Its `User-Agent` links to it.                                                       |

---

## 🛠 Setup & Installation

Requirements:

- Node.js 26 LTS (the exact version is in `.nvmrc`). Install it with the version manager [fnm](https://github.com/Schniz/fnm): `winget install Schniz.fnm`, then `fnm install` in the repository root. Add this line to your PowerShell profile (`notepad $PROFILE`), so that fnm changes the Node.js version when the terminal goes into the folder:

  ```powershell
  fnm env --use-on-cd --version-file-strategy=recursive --shell powershell | Out-String | Invoke-Expression
  ```

- pnpm 12 (the standalone installer of https://pnpm.io/installation, or `npm install -g pnpm@12`). Node.js 26 does not include Corepack, so `corepack enable` does not work.
- PostgreSQL 18 (section "Database").

Install the dependencies of all apps (run from the repository root):

```bash
pnpm install
```

`pnpm install` also makes the Prisma client of the back app in `apps/back/src/generated/` (not in Git).

Copy `apps/front/.env.example` to `apps/front/.env.local`. `pnpm build` stops when `NEXT_PUBLIC_API_URL` is missing, because Next.js puts its value into the browser code at build time.

For the Claude Code tools of this repository, see [`docs/claude-code-tools-setup.md`](docs/claude-code-tools-setup.md).

CI (`.github/workflows/ci.yml`) runs the security check, the lint, the tests, the build, `pnpm audit` and a secret scan on each pull request to `development` and `main`, and on each push to `main`.

This repository is a template, so it has no branch rules. In a real app made from it, set the GitHub branch rules of `main` and `development`: a pull request and the passing CI jobs `checks`, `journey`, `docker` and `secrets` (SEC-06.9 in `docs/security.md`).

Dependabot (`.github/dependabot.yml`) opens update pull requests to `development` each Monday: one group for the minor and patch versions of npm, one pull request for each major version, one group for the GitHub Actions, one group for the base images of the Dockerfiles and one group for the images of `deploy/compose.yaml`. CI checks each pull request. Read the changelog of a major version and the lockfile diff before the merge (SEC-06.11).

---

## 🗄 Database

The back app and the worker use PostgreSQL 18 through Prisma 7. Each database has the built-in locale `C.UTF-8`, so the text order is the same on Windows and Linux.

1. Install PostgreSQL 18 on the PC (the Windows installer of https://www.postgresql.org/download/windows/). Keep the port 5432 and the access from `localhost` only.
2. Make the role `houndex` and the databases `houndex` (development) and `houndex_test` (database tests). Run from the repository root, with a password of your choice:

   ```bash
   psql -U postgres -v pw=<password> -f scripts/dev-db/create-databases.sql
   ```

3. Copy `apps/back/.env.example` to `apps/back/.env` and set `DATABASE_URL=postgresql://houndex:<password>@localhost:5432/houndex`. The Prisma CLI, `pnpm dev` and `pnpm --filter back dev:worker` read this file. A variable of the shell wins over the file. The other commands, for example `start:prod`, read only the shell.
4. Apply the migrations:

   ```bash
   pnpm --filter back db:deploy
   ```

5. Pin the test site queries of the scraper (`node.js`, `react`, `qa` for each site) and write the first site filter catalogs. The command builds the back app first. A second run changes nothing:

   ```bash
   pnpm --filter back db:seed
   ```

The database tests (`*.db-spec.ts`) use the test database. Apply the migrations to it, then run the tests (PowerShell):

```powershell
$env:DATABASE_URL = "postgresql://houndex:<password>@localhost:5432/houndex_test"
pnpm --filter back db:deploy
pnpm --filter back test:db
```

### Migrations

Each migration folder in `apps/back/prisma/migrations/` has `migration.sql` (up) and `down.sql` (rollback). `down.sql` undoes the change and deletes the row of the migration from `_prisma_migrations`, so that `db:deploy` can apply the migration again.

1. Change `apps/back/prisma/schema.prisma`.
2. Make and apply the migration on the development database: `pnpm --filter back db:migrate --name <slug>`.
3. Make the rollback file from the new schema to the schema of the last commit (Git Bash, from the repository root):

   ```bash
   git show HEAD:apps/back/prisma/schema.prisma > old-schema.prisma
   pnpm --filter back exec prisma migrate diff --from-schema prisma/schema.prisma --to-schema ../../old-schema.prisma --script --output prisma/migrations/<folder>/down.sql
   rm old-schema.prisma
   ```

4. Add this line at the end of `down.sql`:

   ```sql
   DELETE FROM "_prisma_migrations" WHERE "migration_name" = '<folder>';
   ```

5. Check the rollback on the test database: run `pnpm --filter back exec prisma db execute --file prisma/migrations/<folder>/down.sql`, then apply the migration again with `pnpm --filter back db:deploy`.

In production, the image target `migrate` (section "Docker") runs `prisma migrate deploy` before the new containers start. To roll back the last migration, run its `down.sql` with `prisma db execute --file`, then deploy the code of the commit before the migration.

---

## 🏃 Running the Project

Run the commands from the repository root.

- Run front and back in watch mode:

```bash
pnpm dev
```

The front app starts when `GET /health` of the back app answers. After 60 seconds with no answer, it starts with a warning. Read the log of `back:dev` then.

- Run one app only:

```bash
pnpm --filter back dev
```

```bash
pnpm --filter front dev
```

- Build all apps:

```bash
pnpm build
```

- Lint all apps:

```bash
pnpm lint
```

- Format all Markdown files with Prettier:

```bash
pnpm format:md
```

- Test the back app (unit tests, then end-to-end tests):

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

- Test the back app with the test database (section "Database"):

```bash
pnpm --filter back test:db
```

### Sign in in development

The app has no real sign-in yet, so the endpoints of a customer and of an admin return `401 Unauthorized`. In development, one token gives the session of the developer, with the role `admin`:

1. Make a token:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

2. Add the line `DEV_ADMIN_TOKEN=<token>` to `apps/back/.env` and to `apps/front/.env.local`, and start `pnpm dev` again.
3. Open <http://localhost:3001/sign-in> and click `Continue as the developer`. The back app makes the account `Developer`.
4. To call the back app with no browser, send the token with each request (in PowerShell, write `curl.exe`):

   ```bash
   curl http://localhost:3000/admin/scrape-status -H "Authorization: Bearer <token>"
   ```

### Start the scraper by hand

The scraper starts at 10:00 and 18:00 Kyiv time. The admin can also start it with one request:

1. Pin the test site queries one time: `pnpm --filter back db:seed`.
2. Start the back app with `pnpm dev`, and the worker in a second terminal with `pnpm --filter back dev:worker`.
3. Start a cycle:

   ```bash
   curl -X POST http://localhost:3000/admin/scrape-cycles -H "Authorization: Bearer <token>"
   ```

4. Read the progress with `GET /admin/scrape-status`.

The response is `409 Conflict` while a scrape waits or runs. With no worker, the jobs wait until it starts. `SCRAPER_SITES=dou` in `apps/back/.env` limits a test to one site.

### Check the search flow

These steps check the way from a new search request to the vacancies of the feed, on the real sites:

1. Do the steps 1 and 2 of "Sign in in development". Add the line `SCRAPER_SAVE_PAGES=true` to `apps/back/.env`: the worker then saves each page of a site in `apps/back/scraped-pages/`.
2. Apply the migrations and the seed: `pnpm --filter back db:deploy`, then `pnpm --filter back db:seed`.
3. Start `pnpm dev`, and in a second terminal `pnpm --filter back dev:worker`.
4. Open <http://localhost:3001/sign-in> and click `Continue as the developer`.
5. Create a search request with one keyword, for example `nestjs`, and click `Open vacancies`.
6. Wait until the progress goes away. The feed has the vacancies.
7. Delete the search request and create it again. The feed has the vacancies at once, and the worker log has no new run: the data of a keyword is fresh for 16 hours.

| Problem                                         | Place to look                                                                                                                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| After the button, the sign-in page opens again. | The tokens of the 2 env files are not equal.                                                                                                                                      |
| The progress does not change.                   | The worker does not run (step 3), or a cycle runs now: <http://localhost:3001/admin/scrape-status>.                                                                               |
| `The last search on <site> did not work.`       | The page `/admin/scrape-status` has the kind of the error. Then read the worker log and the last file in `apps/back/scraped-pages/<site>/`.                                       |
| The search is done, and the feed is empty.      | The pages in `apps/back/scraped-pages/`. A vacancy older than 14 days does not show, and `vacancy_posting` has it. The excluded words and the minimum salary also hide vacancies. |
| A vacancy has wrong data.                       | The saved page of its site, and the adapter in `apps/back/src/scrape/sites/<site>/`.                                                                                              |

### Check the email digest

The worker sends the digest each day at 19:00 Kyiv time. These steps show it at once.

**How it looks**, with example data and no database:

```bash
pnpm --filter back email:preview
```

Then open `apps/back/email-preview/digest.html` in a browser.

**The whole way with a real email:**

1. Do the steps of "Check the search flow", so that the feed has vacancies that you did not open.
2. Open <http://localhost:3001/settings/notifications>, check `Send the digest to my email` and click `Save`.
3. Run this SQL on the development database, with your address. The developer account has an example address, and a digest has only the vacancies found after you turned it on:

   ```sql
   UPDATE app_user SET email = '<your address>' WHERE email = 'developer@houndex.example';
   UPDATE notification_setting SET email_digest_since = now() - interval '7 days';
   ```

4. Add your key to `apps/back/.env`: `RESEND_API_KEY=<key>`. With no key, the next step writes only a log line and sends nothing.
5. Send the digest:

   ```bash
   pnpm --filter back email:digest
   ```

A customer gets one digest a day at most. To send one more today, delete the rows first: `DELETE FROM email_digest;`. When the log says `0 sent`, there is no new vacancy: the last 5 minutes before the run do not count.

---

## 🐳 Docker

Build the three images of the server and test them. The test starts the containers of `deploy/compose.yaml` with an empty PostgreSQL:

```bash
pnpm docker:build
```

```bash
pnpm test:docker
```

CI does the same for each pull request. After a merge into `main`, CI also pushes the images to `ghcr.io/cyberbrainiac`, with the commit SHA as the tag ([`docs/deployment.md`](docs/deployment.md)).

To run one app alone, build its Dockerfile (`apps/back/Dockerfile`, `apps/front/Dockerfile`) from the repository root. Next.js puts `NEXT_PUBLIC_API_URL` into the front code at build time, so it is a build argument, and each API URL needs its own front image.

```bash
docker build -f apps/back/Dockerfile -t template-back .
```

```bash
docker build -f apps/front/Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://api.example.com -t template-front .
```

Run the images. Give the env variables of `apps/back/.env.example` with `-e`. The front image enforces the CSP (`CSP_MODE=enforce`).

```bash
docker run --rm -p 3000:3000 -e DATABASE_URL=postgresql://<user>:<password>@<host>:5432/houndex -e CORS_ORIGIN=https://app.example.com -e APP_VERSION=1.0.0 template-back
```

The target `migrate` of the back image applies the migrations. Run it before a new back image starts:

```bash
docker build -f apps/back/Dockerfile --target migrate -t template-back-migrate .
```

```bash
docker run --rm -e DATABASE_URL=postgresql://<user>:<password>@<host>:5432/houndex template-back-migrate
```

```bash
docker run --rm -p 3001:3001 template-front
```

---

## 🌿 Git Branching Convention

`development` is the work branch. `main` is the release branch. A pull request merges `development` into `main`. This merge is a release: CI tests the commit, and the server gets it with no work by hand ([`docs/deployment.md`](docs/deployment.md)).

Other branches follow a structured naming convention. Format: `type/short-description`

`feature/` — New functionality (e.g., `feature/vacancy-search`)

`bugfix/` — Bug fixes (e.g., `bugfix/fix-company-list`)

`hotfix/` — Critical production fixes (e.g., `hotfix/security-patch`)

`refactor/` — Code improvements without logic changes (e.g., `refactor/clean-search-service`)

`docs/` — Documentation updates (e.g., `docs/update-readme`)

---

## 📝 Commit Standards

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification. Since this is a
monorepo, always specify the scope (the app name or the area) when possible.

<b>Format</b>: `type(scope): description`

<b>Available Types:</b>

- `feat`: A new feature for the user.
- `fix`: A bug fix for the user.
- `docs`: Changes to the documentation.
- `style`: Formatting, missing semi-colons, etc; no production code change.
- `refactor`: Refactoring production code, e.g. renaming a variable.
- `test`: Adding missing tests, refactoring tests; no production code change.
- `chore`: Updating build tasks, dependencies etc; no production code change.
- `ci`: Changes to CI configuration files and scripts.

<b>Scopes:</b> `front`, `back`, `openspec` (specs and the SDD docs), `root` (root config and dependencies).

When a commit belongs to an OpenSpec change, add its ID at the end of the subject: `(openspec <id>)`.

<b>Examples:</b>

- `feat(back): add the vacancy search endpoint (openspec 261120-1432)`
- `fix(front): resolve the company list alignment issue`
- `docs(openspec): add the change for saved searches`
- `chore(root): update project dependencies`
