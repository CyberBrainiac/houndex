# 261226-1418 — High security holes in three packages

Status: Implemented
Type: Bug fix
Depends on: none
Decisions: AH1–AH4 (`design.md` §1)

## Description

| #   | Actual behavior                                                                                                                                                        | Expected behavior                                                                      | Risk |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---- |
| 1   | `pnpm audit --audit-level high` finds 4 high holes in `mysql2`, `parse5` and `domutils`. The CI job `checks` fails for each pull request, so no code can reach `main`. | The audit has no open high hole, and CI passes.                                        | High |
| 2   | A developer can ignore an audit warning with no reason. No check finds it.                                                                                             | `pnpm security:check` gives an error for an ignored warning with no reason next to it. | Low  |

## What changes

- `mysql2` and `parse5` get a version with the fix (AH1).
- The audit ignores the two warnings of `domutils`, each with a reason (AH2, AH3).
- `runChecks()` gives an error for an ignored warning with no reason (AH4).

## Impact

| Area      | Items                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                |
| Files     | `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `scripts/security-check.mjs`, `scripts/security-check.test.mjs` |
| Docs      | `docs/security.md` §6 (SEC-06.6) and §11                                                                 |
| Database  | No change                                                                                                |
| Front app | No change on the screen                                                                                  |

## Validation

- [x] 1. Requirements and scenarios — `security-checks`: 1 ADDED requirement with 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `runChecks()`, `pnpm-workspace.yaml` and the rule SEC-06.6 exist. The key `auditConfig.ignoreGhsas` is a setting of pnpm.
- [x] 3. No conflict — no open change modifies these requirements. Change `261226-1420` adds another requirement to `security-checks`.
- [x] 4. Decisions — AH1–AH3: tasks. AH4: "Ignored audit warnings".
- [x] 5. Tests — `node:test` checks all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a bug report with no history of the work.
- [x] 9. Change ID — `261226-1418` is the only folder with this ID.
- [x] 10. Diagrams — no diagram.
- [x] 11. Security scenarios — no endpoint and no page. The scenarios have the rule ID SEC-06.6.
- [x] 12. Helpers — no helper fits.
