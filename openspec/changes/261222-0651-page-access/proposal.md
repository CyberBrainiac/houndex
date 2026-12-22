# 261222-0651 — Page access

Status: Implemented
Type: Feature
Depends on: 261222-1403 (`CtaButton`, `styles.ts`)
Decisions: PA1–PA11 (`design.md` §1)

## Description

Each page of the front app has an access level: public, customer or admin. A person with no session who opens a protected page goes to the sign-in page, and then back to the same page.
The app has no authorization yet, so a demo mode gives a demo session of a customer or of an admin. The sign-in change later replaces the source of the session, and the pages stay the same.

## What changes

- NEW list `ROUTE_ACCESS` with the access level of each page. A page with no level fails a test (PA1).
- NEW `getSession()`: the one place that tells who uses the app (PA2).
- NEW guards `requireSession()` and `requireAdmin()` that each protected page calls first (PA3, PA4).
- NEW env variable `DEMO_MODE`. With no value, no person has a session (PA5).
- NEW page `/sign-in` with the two demo sessions (PA7, PA8).
- NEW sign-out that deletes the demo session and the loaded data (PA9).

## Impact

| Area              | Items                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change in the back app                                                                                                                                                                                                                                                                                                                                                                                        |
| Pages             | NEW `/sign-in`                                                                                                                                                                                                                                                                                                                                                                                                   |
| Files (front app) | NEW `apps/front/src/lib/routes.ts`, NEW `apps/front/src/lib/session/` (`session.ts`, `guard.ts`, `actions.ts`, `sign-in-target.ts`), NEW `apps/front/src/app/(public)/sign-in/page.tsx`, NEW `apps/front/src/components/sign-out-button.tsx`, NEW `apps/front/src/test/server-only.ts`, `apps/front/src/lib/env.ts`, `apps/front/vitest.config.ts`, `apps/front/playwright.config.ts`, `apps/front/.env.example` |
| Tests             | NEW `routes.spec.ts`, `session.spec.ts`, `guard.spec.ts`, `actions.spec.ts`, `sign-in-target.spec.ts`, `page.spec.tsx` of `/sign-in`, `sign-out-button.spec.tsx`; `env.spec.ts`                                                                                                                                                                                                                                  |
| Docs              | `openspec/project.md` §3, §5, §8                                                                                                                                                                                                                                                                                                                                                                                 |
| Database          | No change                                                                                                                                                                                                                                                                                                                                                                                                        |
| Front app         | The sign-in page, and the guards for the pages of the next changes                                                                                                                                                                                                                                                                                                                                               |

## Validation

- [x] 1. Requirements and scenarios — 9 ADDED requirements with 24 scenarios in 2 deltas (`front-access` 8/21, `front-config` 1/3). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `env.ts`, `vitest.config.ts`, `playwright.config.ts`, `safeRedirectPath()` and `ERROR_TABLE` exist. The new files are marked NEW. The page `/vacancies` comes with change `261222-0652`.
- [x] 3. No conflict — all requirements are ADDED, with names that no other delta and no spec has.
- [x] 4. Decisions — PA1–PA11 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. New terms: Public page, Protected page, Session, Guard, Demo mode, Demo session.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261222-0651` is the only folder with this ID.
- [x] 10. Diagrams — One flowchart in `design.md` §3: each decision has `yes` and `no`, and each path ends.
- [x] 11. Security scenarios — No session, a customer on an admin page, a wrong role and an outside target have scenarios. The two Server Actions need no session (`design.md` §2). Next.js refuses a Server Action with another `Origin` (SEC-01.14).
- [x] 12. Helpers — `safeRedirectPath()` is in use. `signInTarget()` knows the pages of the app, so it is feature code.
