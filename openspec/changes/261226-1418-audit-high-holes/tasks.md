# Tasks — 261226-1418 High security holes in three packages

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `scripts/security-check.test.mjs` — requirement "Ignored audit warnings".

Run `pnpm test:scripts`. Expected failure: the check does not exist.

## 2. Code (step 5)

- [x] Run `pnpm audit --audit-level high` again. When it shows other packages than `mysql2`, `parse5` and `domutils`, update the design first.
- [x] `pnpm-workspace.yaml` — the overrides (AH1) and `auditConfig.ignoreGhsas` with the two reasons (AH2, AH3).
- [x] `pnpm-lock.yaml` — run `pnpm install`.
- [x] `scripts/security-check.mjs` — the check of AH4.
- [x] `docs/security.md` — SEC-06.6 in §6 (an ignored warning needs a reason) and its row in §11.

## 3. Checks

```bash
pnpm audit --audit-level high
```

```bash
pnpm test:scripts
```

```bash
pnpm security:check
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter back test:db
```

```bash
pnpm build
```

Result on 2026-12-27: `pnpm audit --audit-level high` ends with 0 (2 ignored warnings). Scripts 54, back unit 343, e2e 59 and database 218 tests pass. The build and `security:check` pass.
