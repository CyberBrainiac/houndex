# 261224-1144 — Longer time limit of an outbound request

Status: Implemented
Type: Bug fix
Depends on: none
Decisions: OT1–OT3 (`design.md` §1)

## Description

| #   | Actual behavior                                                                                                                                | Expected behavior                                                | Risk |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---- |
| 1   | The worker runs on a slow network. Each request to a site stops after 10 seconds, the run fails, and the customer gets no vacancy of the site. | The worker waits for the slow response, and saves the vacancies. | High |

## What changes

- An outbound call stops after 120 seconds, not after 10 seconds (OT1).

## Impact

| Area      | Items                                                                    |
| --------- | ------------------------------------------------------------------------ |
| Endpoints | No change                                                                |
| Files     | `apps/back/src/common/outbound/safe-fetch.ts`                            |
| Tests     | `apps/back/src/common/outbound/safe-fetch.spec.ts`                       |
| Docs      | `docs/scraper-architecture.md` §10                                       |
| Database  | No change                                                                |
| Front app | No change. The API layer of the front app has no part in these requests. |

## Validation

- [x] 1. Requirements and scenarios — 1 MODIFIED requirement with 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `safeFetch()`, `TIMEOUT` and `RESPONSE_TOO_LARGE` exist.
- [x] 3. No conflict — no other change is open.
- [x] 4. Decisions — OT1 and OT2 are in the requirement "Time and size limits". OT3 is a rule of the design with no change in the code.
- [x] 5. Tests — unit tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a bug report with no history of the work.
- [x] 9. Change ID — `261224-1144` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint, Server Action or page. The scenarios of SEC-08.4 stay.
- [x] 12. Helpers — no new helper.
