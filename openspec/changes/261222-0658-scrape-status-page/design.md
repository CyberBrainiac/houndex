# Design — 261222-0658 Scrape status page

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                | Reason                                                                                                 |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| SS1 | NEW data function `getScrapeStatus()` gives a `ScrapeStatus` of `@repo/shared`. In the demo, it reads the store. The sign-in change replaces its body with `api.get<ScrapeStatus>('/admin/scrape-status', { signal })`. | The type is ready, so the page fits the endpoint with no change. A real call today always gives `401`. |
| SS2 | The page shows the sites in the order of the data, in a `<table>` with a header row. The state is a word, not only a color.                                                                                             | The data is a table. A word works with no style and for a screen reader.                               |
| SS3 | The query key is `['scrape-status']`, with `refetchInterval: 30_000`. When a later load fails, the page keeps the old data and shows the error block above it.                                                          | A run writes a sign of life each minute. Old data with its time is better than an empty page.          |
| SS4 | The page has no button that starts or stops a scrape.                                                                                                                                                                   | The endpoint only reads.                                                                               |

## 2. Shapes and texts

```ts
// apps/front/src/features/scrape-status/scrape-status.api.ts
export function getScrapeStatus(options?: { signal?: AbortSignal }): Promise<ScrapeStatus>;
```

| Part         | Text                                                                                                                                                                              |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cycle        | `Last cycle: 22 Dec 2026, 18:00. State: Running.` or `No cycle yet.`                                                                                                              |
| Cycle states | `running` → `Running`, `late` → `Late`, `done` → `Done`                                                                                                                           |
| Table header | `Site`, `State`, `Queries`, `Keyword`, `Found`, `New`, `Started`, `Duration`, `Error`                                                                                             |
| Site states  | `idle` → `No run yet`, `running` → `Running`, `stale` → `No sign of life`, `done` → `Done`, `failed` → `Failed`, `blocked` → `Blocked by the site`, `interrupted` → `Interrupted` |
| `Queries`    | `2 of 3`                                                                                                                                                                          |
| `Duration`   | `4 min 5 s`                                                                                                                                                                       |
| `null` value | `–`                                                                                                                                                                               |
| Load         | Button `Load again`, text `Loaded: 22 Dec 2026, 18:04`                                                                                                                            |

The component is `ScrapeStatusView` in `scrape-status-view.tsx`. The demo data has the 3 sites with the states `running`, `done` and `blocked`.
