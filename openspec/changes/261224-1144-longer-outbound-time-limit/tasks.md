# Tasks — 261224-1144 Longer time limit of an outbound request

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/src/common/outbound/safe-fetch.spec.ts` — the new scenario and the new time of the timeout.

Run the tests. The new scenario must fail for the expected reason: the call stops after 10 seconds.

## 2. Code (step 5)

- [x] `apps/back/src/common/outbound/safe-fetch.ts` — the time limit (OT1).
- [x] `docs/scraper-architecture.md` — the time limit in the security rules.
- [x] At the archive (README §9): merge the delta into `openspec/specs/`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm security:check
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Step 4 (before the code): the new scenario failed for the expected reason. The call gave `TIMEOUT` after 10 seconds, not the status `200`.

Step 5 (after the code):

- `pnpm --filter back test`: 343 passed.
- `pnpm security:check` (0 errors), `pnpm helpers:check`, `pnpm build` and `pnpm lint` passed.
