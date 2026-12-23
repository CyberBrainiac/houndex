# 261223-1453 — Warm coat look

Status: Implemented
Type: Feature
Depends on: none
Decisions: WL1–WL6 (`design.md` §1)

## Description

The front app gets the look of the design template: white, cream, beige, brown and near-black, the colors of a bloodhound, with round shapes. Each page and each control uses the same tokens in the light and the dark theme.
Today the front app has gray colors and corners of 6px. It does not agree with the template in `docs/design-system/`.

## What changes

- `globals.css` gets the color, radius and type tokens of `docs/design-system/tokens.css` (WL1).
- The code has no gray class of Tailwind and no `dark:` color pair (WL2).
- `CtaButton` and `CtaLink` get the pill shape and the size `large` (WL3, WL4).
- Cards, blocks and fields get round corners (WL5).

## Impact

| Area              | Items                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints         | No change                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Files (front app) | `apps/front/src/app/globals.css`, `apps/front/src/components/styles.ts`, `apps/front/src/components/cta-button.tsx`, `apps/front/src/components/nav-links.tsx`, `apps/front/src/components/error-block.tsx`, `apps/front/src/app/(public)/layout.tsx`, `apps/front/src/app/(protected)/layout.tsx`, `apps/front/src/features/scrape-status/scrape-status-view.tsx`, `apps/front/src/features/notifications/notification-settings-form.tsx` |
| Tests             | NEW `apps/front/src/app/theme.spec.ts`, `apps/front/src/components/cta-button.spec.tsx`, `apps/front/src/components/error-screen.spec.tsx`, `apps/front/journey/design.journey.ts`                                                                                                                                                                                                                                                         |
| Docs              | `docs/design-system/README.md` "Differences from the code"                                                                                                                                                                                                                                                                                                                                                                                 |
| Database          | No change                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Front app         | The colors and the shapes of all pages                                                                                                                                                                                                                                                                                                                                                                                                     |

## Validation

- [x] 1. Requirements and scenarios — `front-design`: 2 ADDED requirements with 4 scenarios, 1 MODIFIED with 4 scenarios. `front-error-ui`: 1 MODIFIED with 1 scenario. Each scenario has WHEN and THEN.
- [x] 2. Names exist — the files, `CtaButton`, `CtaLink` and the class lists of `styles.ts` exist. `theme.spec.ts` is marked NEW.
- [x] 3. No conflict — no other open change has a delta for `front-design` or `front-error-ui`.
- [x] 4. Decisions — WL1, WL2: "Tokens of the design template", "Readable Error ID". WL3, WL4: "Call to action". WL5: "Shapes of the controls". WL6: the task of `design.journey.ts`.
- [x] 5. Tests — unit tests check 7 scenarios. 2 scenarios have the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense.
- [x] 8. Description — a feature explanation and the limit of today, with no history of the work.
- [x] 9. Change ID — `261223-1453` is the only folder with this ID.
- [x] 10. Diagrams — none.
- [x] 11. Security scenarios — no new endpoint, no Server Action and no new page.
- [x] 12. Helpers — no helper of `docs/general-utility.md` fits, and the change adds none.
