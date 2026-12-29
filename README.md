# Houndex

[![CI](https://github.com/CyberBrainiac/houndex/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/CyberBrainiac/houndex/actions/workflows/ci.yml)

Houndex collects IT vacancies from [Djinni](https://djinni.co), [DOU](https://jobs.dou.ua) and [Happy Monday](https://happymonday.ua) into one feed and tracks the applications of the job seeker.

**Website:** [houndex.online](https://houndex.online)

---

## ✨ Features

- **One feed.** The three sites are checked two times a day. The same vacancy from different sites becomes one card with a link to each source.
- **Search requests.** Keywords, excluded words, a minimum salary and the filters of each site.
- **Only fresh vacancies.** A vacancy with no update for 14 days leaves the feed.
- **Application tracking.** Each vacancy has a status, from applied to offer.
- **Daily email digest.** One email a day with the new vacancies only.

**Status:** in active development. The features above are built. Sign-in is the next step, so visitors of the website see only the public pages for now. Telegram notifications and an MCP server for AI agents are planned.

---

## 🚀 Technologies

| Area           | Technologies                                                             |
| -------------- | ------------------------------------------------------------------------ |
| Language       | TypeScript (strict mode), Node.js 26                                     |
| Monorepo       | pnpm workspaces, Turborepo                                               |
| Front end      | Next.js 16 (App Router), React 19, Tailwind CSS 4, React Query           |
| Back end       | NestJS 12, Prisma 7, PostgreSQL 18, pg-boss (job queue), cheerio, Zod    |
| Tests          | Vitest, supertest, Testing Library, Playwright                           |
| Code quality   | oxlint, ESLint, Prettier                                                 |
| Infrastructure | Docker, GitHub Actions, Caddy, Cloudflare Tunnel, Resend (email sending) |

---

## 🏗 Architecture

```mermaid
flowchart LR
  U["Browser"] --> F["Front app<br/>Next.js"]
  U --> A["API<br/>NestJS"]
  F --> A
  A --> D[("PostgreSQL<br/>data and job queue")]
  W["Worker<br/>NestJS"] --> D
  W --> S["Job sites"]
  W --> R["Resend"]
```

- **API and worker are separate processes** of one NestJS app. The worker runs the scrapers and the email digest, so a restart of the API does not stop them.
- **PostgreSQL is the only store.** It also holds the job queue, so the project needs no Redis.
- **Each job site has its own adapter.** The page loop, the retries, the error classes and the deduplication are shared.

| Path              | Content                                           |
| ----------------- | ------------------------------------------------- |
| `apps/front`      | Next.js application                               |
| `apps/back`       | NestJS application: the API and the worker        |
| `packages/shared` | Types, error codes and helpers that both apps use |
| `openspec`        | Specifications                                    |
| `docs`            | Architecture and developer documentation          |
| `deploy`          | Containers and release scripts of the server      |

---

## 🛠 Installation

The project needs Node.js 26, pnpm 12 and PostgreSQL 18.

### 1. Install the tools

**Windows 11** (PowerShell 7):

```powershell
winget install Git.Git
winget install Schniz.fnm
```

1. Open your PowerShell profile with `notepad $PROFILE` and add this line. It makes [fnm](https://github.com/Schniz/fnm) use the Node.js version of the project:

   ```powershell
   fnm env --use-on-cd --version-file-strategy=recursive --shell powershell | Out-String | Invoke-Expression
   ```

2. Install PostgreSQL 18 with the [Windows installer](https://www.postgresql.org/download/windows/). Keep the port 5432 and remember the password of the user `postgres`.

**macOS** (with [Homebrew](https://brew.sh)):

```bash
brew install git fnm postgresql@18
brew services start postgresql@18
echo 'eval "$(fnm env --use-on-cd --version-file-strategy=recursive --shell zsh)"' >> ~/.zshrc
```

### 2. Get the project

Open a new terminal. From here, the commands are the same on both systems, except for one database command:

```bash
git clone https://github.com/CyberBrainiac/houndex.git
cd houndex
fnm install
npm install -g pnpm@12
pnpm install
```

### 3. Prepare the database

1. Make the database user and the databases. Replace `<password>` with a new password of letters and digits.

   Windows:

   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -v pw=<password> -f scripts/dev-db/create-databases.sql
   ```

   macOS:

   ```bash
   "$(brew --prefix postgresql@18)/bin/psql" -d postgres -v pw=<password> -f scripts/dev-db/create-databases.sql
   ```

2. Make the env files:

   ```bash
   cp apps/back/.env.example apps/back/.env
   cp apps/front/.env.example apps/front/.env.local
   ```

3. In `apps/back/.env`, set `DATABASE_URL=postgresql://houndex:<password>@localhost:5432/houndex` with the same password.
4. Make the tables and write the start data:

   ```bash
   pnpm --filter back db:deploy
   pnpm --filter back db:seed
   ```

### 4. Run the project

| Command                         | What it does                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm dev`                      | Starts the front app (http://localhost:3001) and the back app (http://localhost:3000) |
| `pnpm --filter back dev:worker` | Starts the worker with the scrapers and the email digest. Run it in a second terminal |
| `pnpm build`                    | Builds all apps                                                                       |
| `pnpm lint`                     | Checks the code of all apps                                                           |
| `pnpm --filter back test`       | Runs the unit tests of the back app                                                   |
| `pnpm --filter back test:e2e`   | Runs the end-to-end tests of the back app                                             |
| `pnpm --filter front test`      | Runs the unit tests of the front app                                                  |

All other commands are in [`openspec/project.md`](openspec/project.md) §8.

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

## 🛡 Development Practices

- **AI-assisted development.** Claude Code writes the specs, the tests and the code. The developer reviews each spec before the implementation starts.
- **Security rules with checks.** Each rule in [`docs/security.md`](docs/security.md) has an ID, a reason and a check: a test, a tool or a review.
- **Fair scraping.** The [bot](docs/houndex-bot.md) has an honest `User-Agent`, makes a pause between requests and never bypasses an anti-bot check.
- **Continuous delivery.** GitHub Actions checks each pull request. A merge into `main` goes to the server automatically, and a failed release returns to the previous version.

---

## 📚 Docs

| File                                                                 | Content                                                                                                                                                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`docs/development.md`](docs/development.md)                         | Work on a local PC: migrations, the session of the developer, the scraper and the digest by hand, Docker, dependency updates.                                                        |
| [`docs/general-utility.md`](docs/general-utility.md)                 | The list of the helper functions by topic, and where a new helper goes.                                                                                                              |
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
| [`docs/mailer-architecture.md`](docs/mailer-architecture.md)         | How Houndex sends emails: the daily digest, errors and retries, unsubscribe, tables, tests, how to add another email. Built and deployed. The first digest waits for the sign-in.    |
| [`docs/houndex-bot.md`](docs/houndex-bot.md)                         | The page of the scraper bot for site owners: what it reads, how fast, and how to ask it to stop. Its `User-Agent` links to it.                                                       |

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

---

## 📄 License

Houndex is released under the [MIT License](LICENSE).
