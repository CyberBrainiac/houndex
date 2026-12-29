# Tasks — 261229-1506 Ukrainian version of Djinni

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/back/src/scrape/sites/djinni/fixtures/no-results.html` — the empty page of the Ukrainian version, with `lang="uk"`. NEW `no-results-en.html` — the content of the old file.
- [ ] `apps/back/src/scrape/sites/djinni/djinni.adapter.spec.ts` — "Search request of Djinni", "Result page of Djinni", "Card of Djinni".

Run `pnpm --filter back test djinni`. Expected failure: the request has no header, and the Ukrainian empty page has `empty: false`. The scenario "Card with Ukrainian city names" passes before the code: it protects DU3.

## 2. Code (step 5)

- [ ] `apps/back/src/scrape/sites/djinni/djinni.adapter.ts` — the header in `listRequest()` (DU1) and the two empty texts (DU2).
- [ ] `docs/scraper-architecture.md` §4 — the header, the reason, the two empty texts and the Ukrainian city names. Remove "in English" from the `jobLocation` line.
- [ ] At the archive (README §9): merge the delta into `openspec/specs/djinni-adapter/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm lint
```

```bash
pnpm build
```

After the release, look at the first cycle on the server: the run of `djinni` is `done`, and `vacancy_posting` has Djinni rows with a Ukrainian text.

## 4. Results

To write after the steps 4 and 5.
