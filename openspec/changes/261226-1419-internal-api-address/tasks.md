# Tasks — 261226-1419 Internal address of the back app for the front server

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/front/src/lib/env.spec.ts` — requirement "Internal API address variable".
- [ ] `apps/front/src/lib/api/client.spec.ts` — the 2 new scenarios of "Request URL and headers". Make `window` with `vi.stubGlobal()` for the browser scenario.
- [ ] `apps/front/src/lib/session/session.spec.ts` — requirement "Client IP address of the session request". Mock `headers()` of `next/headers`.

Run `pnpm --filter front test env client session`. Expected failures: the variable is unknown, and `getSession()` sends no `X-Forwarded-For`.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/env.ts` — `API_INTERNAL_URL` (IA1).
- [ ] `apps/front/src/lib/api/client.ts` — the base URL in `buildUrl()` (IA2).
- [ ] `apps/front/src/lib/session/session.ts` — the header (IA3, IA4).
- [ ] `apps/front/.env.example` — a commented line with the use of the variable.
- [ ] `turbo.json` — `API_INTERNAL_URL` in `passThroughEnv` of the task `dev`.
- [ ] `docs/api-layer-client.md` — the two base URLs. `openspec/project.md` §8 — a row of the variable. `docs/auth-architecture.md` §11.5 — the internal address in row 4 is done.
- [ ] Run the review checklist of `docs/security.md` §13 (SEC-00.4).

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm test:scripts
```

```bash
pnpm lint
```

```bash
pnpm --filter front test:journey
```

```bash
pnpm build
```
