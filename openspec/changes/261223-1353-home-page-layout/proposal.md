# 261223-1353 — Home page layout

Status: Implemented
Type: Feature
Depends on: 261223-1453 (the tokens and the size `large`), 261223-1352 (the site header, the footer and `SOURCE_CODE_URL`)
Decisions: HL1–HL10 (`design.md` §1)

## Description

A person who opens the home page learns what Houndex does, how it works and what its benefits are. The page also tells about the application tracker, the AI agent access, the security of the data and the price: Houndex is free.
Today the home page has one title and two short paragraphs. A new person sees no reason to sign in.

## What changes

- The page `/` gets a new first heading and a short introduction (HL1).
- NEW parts below it: the vacancy list, 3 steps, the benefits, the tracker, the AI agent, the security and the price (HL1).
- NEW template of a vacancy card with field names in place of real data (HL2).
- NEW carousel with 7 benefits. It shows 5, 4 or 3 cards, and the screen cuts the first and the last one (HL3, HL4, HL7).
- NEW template of the application list, with statuses that an AI agent updates (HL8).
- NEW dependency `react-icons` for the arrows of the carousel (HL9).
- The layout fits a desktop, a tablet and a phone.

## Impact

| Area              | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints         | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Files (front app) | `apps/front/src/app/(public)/page.tsx`, NEW `apps/front/src/features/home/home-content.ts`, NEW `apps/front/src/features/home/template-card.tsx`, NEW `apps/front/src/features/home/template-applications.tsx`, NEW `apps/front/src/features/home/home-parts.tsx`, NEW `apps/front/src/features/home/home-styles.ts`, NEW `apps/front/src/components/carousel.tsx`, `apps/front/src/components/dog-picture.tsx`, NEW `apps/front/public/illustrations/happy-dog-found.webp`, `apps/front/package.json`, `pnpm-lock.yaml` |
| Tests             | `apps/front/src/app/(public)/page.spec.tsx`, `apps/front/src/app/pages.spec.tsx`, NEW `apps/front/src/components/carousel.spec.tsx`, NEW `apps/front/journey/home.journey.ts`                                                                                                                                                                                                                                                                                                                                            |
| Docs              | `docs/design-system/README.md`, `openspec/project.md` §3, `openspec/README.md` §10                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Database          | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Front app         | The page `/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

## Validation

- [x] 1. Requirements and scenarios — `front-pages`: 6 ADDED requirements with 16 scenarios, 1 MODIFIED with 2 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `CtaLink`, `DogPicture`, `getSession()` and `paths` exist. `SOURCE_CODE_URL` comes from change `261223-1352`, and the size `large` from change `261223-1453`. The new files are marked NEW.
- [x] 3. No conflict — the changes `261223-1352` and `261223-1453` do not modify "Home page". The later draft `261223-1514` changes the page `/` too, and it must follow this change.
- [x] 4. Decisions — HL1, HL5: "Parts of the home page". HL2: "Template of a vacancy card". HL3: "Benefits of Houndex". HL4, HL7: "Carousel". HL8: "Template of the application list". HL6, HL9: the tasks of `page.tsx` and `package.json`. HL10: "Parts of the home page".
- [x] 5. Tests — unit tests check 13 scenarios. 5 scenarios have the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. A task adds the new terms to the glossary.
- [x] 8. Description — a feature explanation and the limit of today, with no history of the work.
- [x] 9. Change ID — `261223-1353` is the only folder with this ID.
- [x] 10. Diagrams — none.
- [x] 11. Security scenarios — no new endpoint, no Server Action and no page with data. The page `/` is public and shows no data of a person.
- [x] 12. Helpers — no helper of `docs/general-utility.md` fits, and the change adds none.
