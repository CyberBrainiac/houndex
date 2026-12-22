# 261222-0624 — Error ID contrast

Status: Implemented
Type: Bug fix
Depends on: none

## Description

| #   | Actual behavior                                                                                                                       | Expected behavior                                                                     | Risk |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---- |
| 1   | The error screen of a Next server error shows the line "Error ID: …" in the dark theme. The text has a contrast of 4.1:1 on the page. | The text has a contrast of 4.5:1 or more on the page in the light and the dark theme. | Low  |

## What changes

- The line "Error ID: <digest>" of `ErrorScreen` uses the color `zinc-400` in the dark theme: 7.5:1 on the page background `#0a0a0a`.
- The light theme keeps the color `zinc-500`: 4.8:1 on the page background `#ffffff`.
- The design system sets the token `muted` to `zinc-400` in the dark theme.

## Impact

| Area              | Items                                                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                               |
| Files (front app) | `apps/front/src/components/error-screen.tsx`                                                                            |
| Tests             | `apps/front/src/components/error-screen.spec.tsx`                                                                       |
| Docs              | `docs/design-system/tokens.json`, `docs/design-system/README.md`, `docs/design-system/components/ErrorScreen/README.md` |
| Database          | No change                                                                                                               |
| Front app         | The line "Error ID: …" is lighter in the dark theme. The light theme does not change.                                   |

## Validation

- [x] 1. Requirements and scenarios — capability `front-error-ui`: 1 ADDED requirement, 1 scenario. The scenario has WHEN and THEN.
- [x] 2. Names exist — `ErrorScreen`, `error-screen.tsx`, `error-screen.spec.tsx` and "The test server error" exist (change `261203-1042`). `docs/design-system/` exists. Nothing is NEW.
- [x] 3. No conflict — no open change. The requirement "Error screen" does not change: the new requirement adds the color of one line.
- [x] 4. Decisions — this change has no `design.md`.
- [x] 5. Tests — a unit test reads the classes of the line. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a bug report table with no history of the work.
- [x] 9. Change ID — `261222-0624` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page with data.
- [x] 12. Helpers — no helper.
