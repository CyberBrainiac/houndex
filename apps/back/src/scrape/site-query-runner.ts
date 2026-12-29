import type { SiteId, SiteQuery } from '../site-query/site-query.types.js';

// The port between the run log and the scrape engine (openspec change 261217-1325, SR8).

/** The totals of a site query, of `prepare()` or of a run. */
export interface RunTotals {
  readonly pages: number;
  readonly requests: number;
  readonly found: number;
  readonly newCount: number;
}

export const ZERO_TOTALS: RunTotals = {
  pages: 0,
  requests: 0,
  found: 0,
  newCount: 0,
};

/** The result of `run()` or `prepare()`. `blocked` ends the run with no retry (SR9). */
export interface RunResult {
  readonly outcome: 'done' | 'blocked';
  readonly totals: RunTotals;
  readonly errorKind?: string;
}

/** What the engine gets for one run. */
export interface RunContext {
  readonly run: {
    readonly id: number;
    readonly cycleId: number | null;
    readonly site: SiteId;
  };
  /** Aborts when the worker stops. The engine checks it between two requests. */
  readonly signal: AbortSignal;
  /**
   * Writes the totals of the current site query (or of `prepare()`) so far, and the
   * heartbeat. The job adds the totals of the run before it (SR10). With `prepare()`, `found`
   * and `newCount` of a site query do not count for the run (openspec change 261229-1507, FF3).
   */
  progress(totals: RunTotals): Promise<void>;
}

/** One run of the engine. It can keep the state of the run, for example a retry budget. */
export interface RunSession {
  /**
   * Runs one time before the first site query, for example to read a feed. Its `found` and
   * `newCount` are the ones of the run (openspec change 261229-1507, FF3).
   */
  prepare?(): Promise<RunResult>;
  run(siteQuery: SiteQuery): Promise<RunResult>;
}

export interface SiteQueryRunner {
  startRun(site: SiteId, context: RunContext): RunSession;
}

/** The token of the SiteQueryRunner. The change of the scrape engine binds the engine. */
export const SITE_QUERY_RUNNER = Symbol('SITE_QUERY_RUNNER');
