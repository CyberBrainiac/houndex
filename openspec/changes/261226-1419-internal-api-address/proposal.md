# 261226-1419 — Internal address of the back app for the front server

Status: Implemented
Type: Feature
Depends on: none
Decisions: IA1–IA4 (`design.md` §1)

## Description

The server of the front app can call the back app at an address inside the network of the containers. The back app then counts these requests for the IP address of the customer.
Today the server uses the public address of the API. On the production server, each `GET /me` would go to the internet and back. All customers would share one rate limit.

## What changes

- NEW env variable `API_INTERNAL_URL` of the front app: the base URL of the API layer on the server (IA1, IA2).
- The browser still uses `NEXT_PUBLIC_API_URL` (IA2).
- `getSession()` sends the IP address of the customer in the header `X-Forwarded-For` (IA3, IA4).

## Impact

| Area      | Items                                                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                         |
| Files     | `apps/front/src/lib/env.ts`, `apps/front/src/lib/api/client.ts`, `apps/front/src/lib/session/session.ts`, `apps/front/.env.example`, `turbo.json` |
| Tests     | `env.spec.ts`, `client.spec.ts` and `session.spec.ts` next to these files                                                                         |
| Docs      | `docs/api-layer-client.md`, `openspec/project.md` §8, `docs/auth-architecture.md` §11.5 (row 4)                                                   |
| Database  | No change                                                                                                                                         |
| Front app | No change on the screen                                                                                                                           |

## Validation

- [x] 1. Requirements and scenarios — `api-client`: 1 MODIFIED requirement with 7 scenarios, 2 of them new. `front-config`: 1 ADDED requirement with 3 scenarios. `front-access`: 1 ADDED requirement with 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `parseFrontEnv()`, `buildUrl()`, `getSession()`, `TRUST_PROXY` and `GET /me` exist. `API_INTERNAL_URL` is marked NEW.
- [x] 3. No conflict — no other open change modifies "Request URL and headers".
- [x] 4. Decisions — IA1: `front-config`. IA2: `api-client`. IA3, IA4: `front-access`.
- [x] 5. Tests — unit tests check all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261226-1419` is the only folder with this ID.
- [x] 10. Diagrams — no diagram.
- [x] 11. Security scenarios — no new endpoint, Server Action or page. The new scenarios have the rule IDs SEC-07.2, SEC-07.3 and SEC-09.8.
- [x] 12. Helpers — `docs/general-utility.md` has no helper that checks an IP address in the front app. `isIP()` of `node:net` does it.
