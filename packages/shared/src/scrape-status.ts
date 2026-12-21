// The data of GET /admin/scrape-status (openspec change 261217-1357, ST2, design.md §2).
// The times are ISO texts in UTC.

/** The state of a site: `idle` with no run, `stale` for a stale run, else the status of its latest run (ST3, ST4). */
export type ScrapeSiteState =
  'idle' | 'running' | 'stale' | 'done' | 'failed' | 'blocked' | 'interrupted';

/** `done`: each enabled site has a `done` or `blocked` run of the cycle; else `late` after the deadline (ST5). */
export type ScrapeCycleState = 'running' | 'late' | 'done';

/** The last cycle (ST5). */
export interface ScrapeCycleStatus {
  id: number;
  startedAt: string;
  deadlineAt: string;
  state: ScrapeCycleState;
}

/** The latest run of one enabled site. A site with no run has `idle` and `null` fields (ST3). */
export interface ScrapeSiteStatus {
  /** A site of the scraper, for example `dou`. */
  site: string;
  state: ScrapeSiteState;
  runId: number | null;
  kind: 'cycle' | 'query' | null;
  queriesDone: number | null;
  queriesTotal: number | null;
  /** The keyword of the site query that runs now. */
  currentQuery: string | null;
  pages: number | null;
  found: number | null;
  newCount: number | null;
  startedAt: string | null;
  heartbeatAt: string | null;
  finishedAt: string | null;
  /** From the start to the end, or to now for a run with no end, in whole seconds. */
  durationSeconds: number | null;
  /** The kind of the error only: no message (ST6). */
  errorKind: string | null;
}

/** The last cycle and one item for each enabled site, in the order of `SCRAPER_SITES` (ST2). */
export interface ScrapeStatus {
  cycle: ScrapeCycleStatus | null;
  sites: ScrapeSiteStatus[];
}
