# Tasks — 261230-1533 Daily limit of the email digests

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/back/test/email-digest.db-spec.ts` — "Daily limit of the digests".

Run `pnpm --filter back test:db email-digest`. Expected failure: the sender gets 61 calls.

## 2. Code (step 5)

- [ ] `apps/back/src/email-digest/email-digest.job.ts` — the count at the start of the run, the stop and the alert (DL1–DL3).
- [ ] `docs/mailer-architecture.md` — the limit and the new reason of the alert.
- [ ] At the archive (README §9): update `openspec/specs/email-digest/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:db
```

```bash
pnpm lint
```

```bash
pnpm build
```
