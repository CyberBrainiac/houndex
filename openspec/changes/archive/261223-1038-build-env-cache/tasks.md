# Tasks — 261223-1038 Build cache and env files

## 1. Unit tests (step 4)

- [x] `scripts/repo-config.test.mjs` — requirement "Env files in the build cache".

Run the tests. They must fail for the expected reason: the task `build` has no `inputs`.

## 2. Code (step 5)

- [x] `turbo.json` — `inputs` of the task `build`.
- [x] `CLAUDE.md` — the line about `turbo.json`.
- [x] Build with two values of `NEXT_PUBLIC_API_URL` in `apps/front/.env.local`. The second build does not come from the cache.
- [x] At the archive (README §9): merge the delta into `openspec/specs/repo-config/spec.md`.

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm build
```

## 4. Results

Step 4 (before the code): the new test failed, because the task `build` had no `inputs`. A build with a new `NEXT_PUBLIC_API_URL` in `.env.local` was a cache hit.

Step 5 (after the code):

- `pnpm test:scripts`: 47 passed. `pnpm build` passed.
- A build with a new `NEXT_PUBLIC_API_URL` in `.env.local` was a cache miss, and the built code had the new address. A second build with the same value was a cache hit.
