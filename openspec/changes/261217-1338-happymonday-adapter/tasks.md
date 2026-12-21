# Tasks — 261217-1338 Happy Monday adapter

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW fixtures in `apps/back/src/scrape/sites/happymonday/fixtures/` (HM8). Take the jobs from a real response of the feed; replace the company names and texts; keep the field shapes. The shapes come from the feed of 2026-12-21 (271 jobs in the group `it`) and its page for developers: numbers for `id`, objects `{ id, name, slug }` for cities and categories, times with the offset `+00:00`, and also `status`, `post_status`, `is_anonymous`, `job_type`, `expires_at`.
- [x] NEW `apps/back/src/common/html.spec.ts` — "HTML to plain text".
- [x] NEW `apps/back/src/scrape/sites/happymonday/happymonday.adapter.spec.ts` — "Feed request of Happy Monday", "Feed page of Happy Monday", "Card of Happy Monday", "Happy Monday pace". Set the time with `vi.setSystemTime()`.

Run `pnpm --filter back test html happymonday`. Expected failure: `html.ts` and `happymonday.adapter.ts` do not exist. Result: both files fail with `Cannot find module`.

## 2. Code (step 5)

- [ ] `apps/back/package.json` — add `cheerio` `1.2.0` (exact version). Run `pnpm install`.
- [ ] NEW `apps/back/src/common/html.ts` — `htmlToText(html)` with a one-sentence JSDoc (HM6).
- [ ] `docs/general-utility.md` §4.1 — row of `htmlToText(html)` "(strip tags, plain text)".
- [ ] `apps/back/src/common/outbound/allowed-hosts.ts` — the host `happymonday.ua` with `maxConcurrent: 1`, `minIntervalMs: 2500` (HM1, SEC-08.1).
- [ ] NEW `apps/back/src/scrape/sites/happymonday/happymonday.schema.ts` — the page schema and `cardSchema` (HM3, HM4).
- [ ] NEW `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts` — `feedRequest()`, `parseList()`, `toPosting()` (HM2, HM3, HM5).
- [ ] `apps/back/src/scrape/scrape.module.ts` — add `HappyMondayAdapter` to `SITE_ADAPTERS`.
- [ ] `docs/houndex-bot.md` — Happy Monday in the site list: the official feed, one request every 2.5 s or more.
- [ ] `docs/scraper-architecture.md` §4 — the feed request uses the group `it`; each run reads the changes since the last run.
- [ ] At the archive (README §9): make `openspec/specs/happymonday-adapter/spec.md` and `openspec/specs/back-helpers/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm helpers:check
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

## 4. Results

Not run yet.
