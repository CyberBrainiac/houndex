# 261223-1352 — Site header

Status: Implemented
Type: Feature
Depends on: 261223-1453 (the tokens and the sizes of the call to action)
Decisions: SH1–SH9 (`design.md` §1)

## Description

A person sees the same header on each public page and each protected page. The header shows the navigation, and a new account menu holds the settings and the sign-out.
On a phone, one button opens the navigation and the account items, so the header stays one line high. The error pages have no header.
Today the header of the public pages has no navigation, and the header of the protected pages has three lines on a phone.

## What changes

- NEW `SiteHeader`: one header for the public and the protected pages (SH1).
- The links `Vacancies`, `Applications` and `Search requests` also show on a public page to a person with a session (SH1).
- NEW account menu with the name, the email, `Settings`, `Sign out`, and `Scrape status` for an admin (SH2, SH3).
- NEW menu on a screen that is narrower than 768px (SH4).
- `Sign in` in the header is the same dark call to action as on the home page (SH9).
- The error pages and the not found page of a protected address show no header (SH6).
- The footer gets the link `Source code` (SH7).

## Impact

| Area              | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Files (front app) | NEW `apps/front/src/components/site-header.tsx`, NEW `apps/front/src/components/header-menu.tsx`, `apps/front/src/components/nav-links.tsx`, `apps/front/src/components/sign-out-button.tsx`, `apps/front/src/components/styles.ts`, `apps/front/src/lib/routes.ts`, `apps/front/src/app/(public)/layout.tsx`, `apps/front/src/app/(app)/(protected)/layout.tsx`. Moved: the folder `apps/front/src/app/(protected)/` to `apps/front/src/app/(app)/(protected)/`. Deleted: `apps/front/src/app/(protected)/error.tsx`, `apps/front/src/app/(protected)/not-found.tsx` |
| Tests             | NEW `header-menu.spec.tsx`, NEW `apps/front/journey/header.journey.ts`, `(public)/layout.spec.tsx`, `(protected)/layout.spec.tsx`, `pages.spec.tsx`, `pages.journey.ts`                                                                                                                                                                                                                                                                                                                                                                                               |
| Docs              | `docs/frontend-error-handling.md` §5, `docs/design-system/README.md`, `openspec/project.md` §3, `openspec/README.md` §10                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Database          | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Front app         | The header of all pages, except the error pages                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

## Validation

- [x] 1. Requirements and scenarios — `front-pages`: 5 ADDED requirements with 11 scenarios, 3 MODIFIED with 9 scenarios, 1 REMOVED with a reason. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `NavLinks`, `SignOutButton`, `getSession()`, `ROUTE_ACCESS` and the layouts exist. The new files are marked NEW.
- [x] 3. No conflict — change `261223-1353` modifies only "Home page". Change `261223-1514` is archived. The delta uses its text of "Guard of each protected page" and its session `getOptionalSession()`, and removes "Pages of errors keep the navigation".
- [x] 4. Decisions — SH1: "Main navigation", "Public header and footer". SH2, SH3: "Account menu". SH4: "Menu on a narrow screen". SH5: "Open and close of a header menu". SH6: "Pages of errors have no header". SH7: "Public header and footer". SH8: "Fields of the session in the header". SH9: "Public header and footer".
- [x] 5. Tests — unit tests check 13 scenarios. 7 scenarios have the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. A task adds the new term to the glossary.
- [x] 8. Description — a feature explanation and the limit of today, with no history of the work.
- [x] 9. Change ID — `261223-1352` is the only folder with this ID.
- [x] 10. Diagrams — none.
- [x] 11. Security scenarios — no new endpoint, no new Server Action and no new page. SEC-01.4, SEC-01.6 and SEC-02.5 have scenarios.
- [x] 12. Helpers — no helper of `docs/general-utility.md` fits, and the change adds none.
