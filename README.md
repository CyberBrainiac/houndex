# Houndex

[![CI](https://github.com/CyberBrainiac/houndex/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/CyberBrainiac/houndex/actions/workflows/ci.yml)

Houndex collects IT vacancies from [Djinni](https://djinni.co), [DOU](https://jobs.dou.ua) and [Happy Monday](https://happymonday.ua) into one feed and tracks the applications of the job seeker.

**Website:** [houndex.online](https://houndex.online)

## Features

- **One feed.** The three sites are checked two times a day. The same vacancy from different sites becomes one card with a link to each source.
- **Search requests.** Keywords, excluded words, a minimum salary and the filters of each site.
- **Only fresh vacancies.** A vacancy with no update for 14 days leaves the feed.
- **Application tracking.** Each vacancy has a status, from applied to offer.
- **Daily email digest.** One email a day with the new vacancies only.

**Status:** in active development. The features above are built. Sign-in is the next step, so visitors of the website see only the public pages for now. Telegram notifications and an MCP server for AI agents are planned.

## Tech stack

| Area           | Technologies                                                             |
| -------------- | ------------------------------------------------------------------------ |
| Language       | TypeScript (strict mode), Node.js 26                                     |
| Monorepo       | pnpm workspaces, Turborepo                                               |
| Front end      | Next.js 16 (App Router), React 19, Tailwind CSS 4, React Query           |
| Back end       | NestJS 12, Prisma 7, PostgreSQL 18, pg-boss (job queue), cheerio, Zod    |
| Tests          | Vitest, supertest, Testing Library, Playwright                           |
| Code quality   | oxlint, ESLint, Prettier                                                 |
| Infrastructure | Docker, GitHub Actions, Caddy, Cloudflare Tunnel, Resend (email sending) |

## Architecture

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

## Development approach

- **Spec-driven development.** Each feature starts as a specification with requirements and scenarios in [`openspec/`](openspec/README.md). Claude Code writes the specs, the tests and the code. The developer reviews each spec before the implementation starts.
- **Tests first.** Each scenario of a spec becomes a test, and the test must fail before the code exists.
- **Security rules with checks.** Each rule in [`docs/security.md`](docs/security.md) has an ID, a reason and a check: a test, a tool or a review.
- **Fair scraping.** The [bot](docs/houndex-bot.md) has an honest `User-Agent`, makes a pause between requests and never bypasses an anti-bot check.
- **Continuous delivery.** GitHub Actions checks each pull request. A merge into `main` goes to the server automatically, and a failed release returns to the previous version.

## Documentation

| Topic        | Pages                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Development  | [Local setup and conventions](docs/development.md), [project context](openspec/project.md), [helper functions](docs/general-utility.md), [Claude Code tools](docs/claude-code-tools-setup.md) |
| Architecture | [Scrapers](docs/scraper-architecture.md), [user data](docs/user-data-architecture.md), [emails](docs/mailer-architecture.md), [sign-in (plan)](docs/auth-architecture.md)                     |
| Front end    | [Design system](docs/design-system/README.md), [API client](docs/api-layer-client.md), [error handling](docs/frontend-error-handling.md)                                                      |
| Back end     | [Error handling](docs/backend-error-handling.md), [security rules](docs/security.md)                                                                                                          |
| Operations   | [Deployment](docs/deployment.md), [server setup](docs/server-setup.md), [domain and email](docs/domain-and-email-setup.md)                                                                    |

## License

Houndex is released under the [MIT License](LICENSE).
