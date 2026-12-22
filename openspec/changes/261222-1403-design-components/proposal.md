# 261222-1403 — Design components

Status: Implemented
Type: Feature
Depends on: none
Decisions: DC1–DC8 (`design.md` §1)

## Description

The front app shows its text, buttons, focus ring and dog pictures as the design template (`docs/design-system/`) describes them. New pages build their screens from the same components.
Today the app has plain buttons, Arial text and no pictures.

## What changes

- The text of all pages is in Geist. All links, buttons and fields have the focus ring of the template (DC1, DC2).
- NEW `CtaButton` and `CtaLink`: the call to action with a paw print and its press animation (DC3, DC4).
- NEW `PawTrail`: the paw prints after a save that succeeds (DC5).
- The error screen and the not found page show a sad dog. The error block and the error screen use `CtaButton` (DC6, DC7).
- NEW class lists for text links, fields, cards and page columns (DC8).

## Impact

| Area              | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Files (front app) | `apps/front/src/app/globals.css`, `apps/front/src/app/not-found.tsx`, NEW `apps/front/src/components/paw.tsx`, NEW `apps/front/src/components/cta-button.tsx`, NEW `apps/front/src/components/paw-trail.tsx`, NEW `apps/front/src/components/dog-picture.tsx`, NEW `apps/front/src/components/styles.ts`, `apps/front/src/components/error-block.tsx`, `apps/front/src/components/error-screen.tsx`, NEW `apps/front/public/illustrations/` (copies of 4 files of `docs/design-system/assets/`) |
| Tests             | NEW `cta-button.spec.tsx`, NEW `paw-trail.spec.tsx`, `error-screen.spec.tsx`, `not-found.spec.tsx`, NEW `apps/front/journey/design.journey.ts`                                                                                                                                                                                                                                                                                                                                                  |
| Docs              | `docs/design-system/README.md` ("Differences from the code"), `openspec/project.md` §3                                                                                                                                                                                                                                                                                                                                                                                                          |
| Database          | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Front app         | The error screens in the design of the template                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Validation

- [x] 1. Requirements and scenarios — 5 ADDED requirements with 10 scenarios (`front-design`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — the existing components are in the code. The new files are marked NEW.
- [x] 3. No conflict — all requirements are ADDED. The texts and the actions of `front-error-ui` stay.
- [x] 4. Decisions — DC1–DC8 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check 7 scenarios. 3 scenarios have the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. New term: CTA.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261222-1403` is the only folder with this ID.
- [x] 10. Diagrams — none.
- [x] 11. Security scenarios — no endpoint, no Server Action and no page with data.
- [x] 12. Helpers — no helper fits, and the change adds none.
