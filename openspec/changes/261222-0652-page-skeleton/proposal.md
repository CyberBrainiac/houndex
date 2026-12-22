# 261222-0652 — Page skeleton

Status: Implemented
Type: Feature
Depends on: 261222-0651 (`ROUTE_ACCESS`, `requireSession()`, `requireAdmin()`, `/sign-in`, `SignOutButton`), 261222-1403 (`CtaLink`, `DogPicture`, `styles.ts`)
Decisions: PS1–PS10 (`design.md` §1)

## Description

A person can open each basic page of Houndex and go from page to page with the navigation. The public pages are the home page, the sign-in page, the privacy policy and the terms of use. The other pages need a session.
Each page of this change has its address, its title and its heading. The next changes add the content of each page. The home page of today is the template page of Next.js.

## What changes

- NEW pages for the vacancies, the applications, the search requests, the settings and the scrape status (PS1).
- The home page tells what Houndex does, and links to the sign-in page (PS7).
- NEW pages `/privacy` and `/terms` with a placeholder text (PS8).
- NEW header and footer of the public pages, and NEW navigation of the protected pages (PS2, PS3).
- A wrong ID in an address shows the not found page (PS5).
- An error or a wrong address inside the protected pages keeps the navigation on the screen (PS4).
- Each page has its own title in the browser tab. The search engines do not index the protected pages (PS6).

## Impact

| Area              | Items                                                                                                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                                                               |
| Pages             | `/`, NEW `/privacy`, `/terms`, `/vacancies`, `/vacancies/[id]`, `/applications`, `/search-requests`, `/search-requests/new`, `/search-requests/[id]`, `/settings`, `/settings/notifications`, `/settings/agent-access`, `/admin/scrape-status`          |
| Files (front app) | `apps/front/src/app/layout.tsx`, `apps/front/src/app/page.tsx` (moves to `(public)/page.tsx`), NEW `apps/front/src/app/(public)/`, NEW `apps/front/src/app/(protected)/`, NEW `apps/front/src/components/nav-links.tsx`, `apps/front/src/lib/routes.ts` |
| Files (shared)    | NEW `packages/shared/src/utils/number.ts`, `packages/shared/src/index.ts`                                                                                                                                                                               |
| Tests             | NEW `apps/front/src/app/pages.spec.tsx`, NEW specs of the two layouts, the home page and `nav-links.tsx`, NEW `packages/shared/src/utils/number.spec.ts`, NEW `apps/front/journey/pages.journey.ts`                                                     |
| Docs              | `openspec/project.md` §3, §5, `docs/general-utility.md` §4.2, `docs/design-system/README.md` ("Not synced"), `docs/frontend-error-handling.md` §5.3                                                                                                     |
| Database          | No change                                                                                                                                                                                                                                               |
| Front app         | All basic pages open, with their headings and the navigation                                                                                                                                                                                            |

## Validation

- [x] 1. Requirements and scenarios — 12 ADDED requirements with 25 scenarios in 2 deltas (`front-pages` 11/23, `shared-helpers` 1/2). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `layout.tsx`, `page.tsx`, `error.tsx`, `not-found.tsx`, `ErrorScreen` and `Providers` exist. The new pages and files are marked NEW.
- [x] 3. No conflict — all requirements are ADDED, with names that no other delta and no spec has.
- [x] 4. Decisions — PS1–PS10 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check 20 scenarios, and 5 scenarios have the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261222-0652` is the only folder with this ID.
- [x] 10. Diagrams — One page map and one flow direction in `design.md` §2.
- [x] 11. Security scenarios — No session, a customer on an admin page and a wrong ID have scenarios. The pages have no data and change nothing.
- [x] 12. Helpers — NEW helper `parseId()` with a task for its row.
