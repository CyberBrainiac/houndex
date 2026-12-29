# 261229-1510 — Check of the scraper from outside the server

Status: Implemented
Type: Feature
Depends on: none
Decisions: SW1–SW7 (`design.md` §1)

## Description

After each scheduled cycle, GitHub asks Houndex if the cycle finished. When it did not finish, or when the server does not answer, GitHub sends an email to the developer.
Today a stopped worker or server cannot report itself, so a missing cycle gives no message at all.

## What changes

- NEW public endpoint `GET /health/scrape`: `200` when the last scheduled cycle finished in time, else `503` (SW1–SW4).
- NEW GitHub workflow `scrape-watch.yml`: it calls the endpoint 2 times a day, after each cycle (SW5–SW7).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                       |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `GET /health/scrape`                                                                                                                                                                                                                                                                                                    |
| Files     | NEW `apps/back/src/scrape/status/scrape-health.controller.ts`, NEW `scrape-health.service.ts` and NEW `cycle-state.ts` in the same folder, `scrape-status.service.ts`, `scrape-status.module.ts`, `apps/back/src/scrape/scrape-cycle.ts`, `apps/back/src/scrape/scrape-queues.ts`, NEW `.github/workflows/scrape-watch.yml` |
| Tests     | NEW `apps/back/src/scrape/scrape-cycle.spec.ts`, NEW `apps/back/test/scrape-health.db-spec.ts`, `scripts/ci-config.test.mjs`                                                                                                                                                                                                |
| Docs      | `docs/scraper-architecture.md` §5.4 and §9; `docs/deployment.md` §4 and §7; `docs/security.md`; `openspec/project.md` §3 and §8; `openspec/README.md` §10                                                                                                                                                                   |
| Database  | No change                                                                                                                                                                                                                                                                                                                   |
| Front app | No change                                                                                                                                                                                                                                                                                                                   |

## Validation

- [x] 1. Requirements and scenarios — 3 ADDED requirements with 11 scenarios in 1 delta (`scrape-watch`, NEW). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `openCycle()`, `CYCLE_SCHEDULE`, `ScrapeStatusService`, `createTestApp()`, `SERVICE_UNAVAILABLE` and `scripts/ci-config.test.mjs` exist. The route, the workflow and the other files are marked NEW.
- [x] 3. No conflict — no other open change has a delta for `scrape-watch`. "Cycle start" and "Status of each site" do not change.
- [x] 4. Decisions — SW1, SW3: "Health of the scheduled cycle". SW2: "Last due cycle". SW4: a task. SW5, SW6: "Scheduled check of the scraper". SW7: `design.md` §2 gives the limits.
- [x] 5. Tests — unit tests, a database test and `node:test` check all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new term "Due cycle" is in the glossary task.
- [x] 8. Description — a feature explanation with the business need.
- [x] 9. Change ID — `261229-1510` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — `GET /health/scrape` is public and has no input. The delta has the scenarios for no session (SEC-01.3) and for no details (SEC-05.5).
- [x] 12. Helpers — the change uses `kyivDay()` and `parseKyivDateTime()`. `lastDueSlot()` stays in the scraper, because it reads the hours of the cycle.
