import type { ScrapeSiteStatus, ScrapeStatus } from "@repo/shared";

const MINUTE_MS = 60 * 1000;

/** One cycle that runs now: one site is done, one runs and one is blocked (openspec change 261222-0658). */
export function createDemoScrapeStatus(now: number): ScrapeStatus {
  const ago = (minutes: number) =>
    new Date(now - minutes * MINUTE_MS).toISOString();
  const run: ScrapeSiteStatus = {
    site: "djinni",
    state: "running",
    runId: 21,
    kind: "cycle",
    queriesDone: 2,
    queriesTotal: 3,
    currentQuery: "react",
    pages: 6,
    found: 84,
    newCount: 7,
    startedAt: ago(5),
    heartbeatAt: ago(0),
    finishedAt: null,
    durationSeconds: 300,
    errorKind: null,
  };
  return {
    cycle: {
      id: 7,
      startedAt: ago(5),
      deadlineAt: ago(-45),
      state: "running",
    },
    sites: [
      run,
      {
        ...run,
        site: "dou",
        state: "blocked",
        runId: 22,
        queriesDone: 1,
        currentQuery: null,
        pages: 1,
        found: 25,
        newCount: 2,
        finishedAt: ago(4),
        durationSeconds: 61,
        errorKind: "block",
      },
      {
        ...run,
        site: "happymonday",
        state: "done",
        runId: 23,
        queriesDone: 3,
        currentQuery: null,
        pages: 2,
        found: 31,
        newCount: 4,
        finishedAt: ago(3),
        durationSeconds: 118,
      },
    ],
  };
}
