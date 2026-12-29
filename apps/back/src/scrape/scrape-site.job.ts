import { Logger } from '@nestjs/common';
import type { FactoryProvider } from '@nestjs/common';
import { collapseSpaces } from '@repo/shared';
import { ALERT_PORT } from '../alerts/alert-port.js';
import type { AlertEvent, AlertPort, AlertType } from '../alerts/alert-port.js';
import type { ErrorLogger } from '../common/errors/error-logger.js';
import { logError } from '../common/errors/error-logger.js';
import { toAppError } from '../common/errors/to-app-error.js';
import type { JobContext, JobHandler } from '../common/queue/job-handler.js';
import type { ScrapeRun } from '../generated/prisma/client.js';
import { SiteQueryService } from '../site-query/site-query.service.js';
import type { SiteId, SiteQuery } from '../site-query/site-query.types.js';
import { RunLogService } from './run-log.service.js';
import type { QueryStep, RunEnd } from './run-log.service.js';
import { SITE_QUEUE_OPTIONS, siteQueueName } from './scrape-queues.js';
import type { SiteJobData } from './scrape-queues.js';
import { SITE_QUERY_RUNNER, ZERO_TOTALS } from './site-query-runner.js';
import type {
  RunContext,
  RunResult,
  RunTotals,
  SiteQueryRunner,
} from './site-query-runner.js';

/** The timer of the heartbeat while a site query runs (SR10). */
const HEARTBEAT_MS = 60_000;
/** A query job skips a site query that a run did in this time (SR11). */
const RECENT_MS = 60 * 60_000;
const ERROR_KIND = /^[a-z][a-z0-9_.-]{0,39}$/;
const ERROR_MESSAGE_MAX = 200;
/** The regular expression below reads at most this part of a long message. */
const ERROR_TEXT_MAX = 2000;
/** A URL with a query string or a fragment: group 1 is the part before them (AL8). */
const URL_WITH_QUERY = /(https?:\/\/[^\s?#]*)[?#]\S*/gi;
/** The failed runs that need a person (openspec change 261217-1355, AL5). */
const FAILED_ALERTS: Readonly<Record<string, AlertType>> = {
  layout: 'parser.layout_changed',
  'list-not-found': 'parser.list_not_found',
};

function addTotals(a: RunTotals, b: RunTotals): RunTotals {
  return {
    pages: a.pages + b.pages,
    requests: a.requests + b.requests,
    found: a.found + b.found,
    newCount: a.newCount + b.newCount,
  };
}

/**
 * The totals of a site query for the run. `prepare()` has counted each vacancy of the feed, so
 * the matches of a site query do not count again (openspec change 261229-1507, FF3).
 */
function withoutMatches(totals: RunTotals): RunTotals {
  return { ...totals, found: 0, newCount: 0 };
}

/** The `kind` of the error when it has a valid one, else `internal` (SR9). */
function errorKindOf(error: unknown): string {
  const kind = (error as { kind?: unknown } | null)?.kind;
  return typeof kind === 'string' && ERROR_KIND.test(kind) ? kind : 'internal';
}

/**
 * The message with no line breaks, at most 200 characters (SR9, SEC-03.10), and with no query
 * string or fragment of a URL (openspec change 261217-1355, AL8, SEC-10.6).
 */
function errorMessageOf(error: unknown): string {
  const message = error instanceof Error ? error.message : 'Unknown error';
  const text = collapseSpaces(message.slice(0, ERROR_TEXT_MAX))
    .replace(URL_WITH_QUERY, '$1')
    .trim();
  return Array.from(text).slice(0, ERROR_MESSAGE_MAX).join('');
}

/**
 * The job of one site queue: a cycle job runs the active site queries of the site, a query
 * job runs one new site query (openspec change 261217-1325, SR5–SR11). At the end of a run
 * that needs a person, it sends an alert (openspec change 261217-1355, AL5).
 */
export class ScrapeSiteJob implements JobHandler<SiteJobData> {
  readonly queue: string;
  readonly queueOptions = SITE_QUEUE_OPTIONS;
  private readonly logger: Logger;

  constructor(
    readonly site: SiteId,
    private readonly runLog: RunLogService,
    private readonly siteQueries: SiteQueryService,
    private readonly runner: SiteQueryRunner,
    private readonly alerts: AlertPort,
    private readonly log: ErrorLogger = logError,
  ) {
    this.queue = siteQueueName(site);
    this.logger = new Logger(this.queue);
  }

  async handle(job: JobContext<SiteJobData>): Promise<void> {
    const data = job.data;
    if (data?.site !== this.site) {
      throw new Error(`The job data has another site than ${this.queue}`);
    }
    if (data.kind === 'cycle') return this.runCycle(job, data.cycleId);
    if (data.kind === 'query') return this.runQuery(job, data.siteQueryId);
    throw new Error(`Unknown job kind in ${this.queue}`);
  }

  /** The active site queries that no run of the same cycle has done (SR6). */
  private async runCycle(
    job: JobContext<SiteJobData>,
    cycleId: number,
  ): Promise<void> {
    await this.runLog.interruptRunning({ site: this.site, cycleId });
    const active = await this.siteQueries.listActive(this.site);
    const done = await this.runLog.doneQueryIds(this.site, cycleId);
    const left = active.filter((siteQuery) => !done.has(siteQuery.id));
    const run = await this.runLog.startRun({
      site: this.site,
      kind: 'cycle',
      cycleId,
      jobId: job.id,
      queriesTotal: active.length,
      queriesDone: active.length - left.length,
    });
    await this.execute(run, left, job.signal);
  }

  /** One new site query, when it is active and no run did it in the last hour (SR11). */
  private async runQuery(
    job: JobContext<SiteJobData>,
    siteQueryId: number,
  ): Promise<void> {
    // pg-boss keeps the job ID for a retry.
    await this.runLog.interruptRunning({ jobId: job.id });
    const siteQuery = await this.siteQueries.findActive(this.site, siteQueryId);
    const lastScraped = siteQuery?.lastScrapedAt?.getTime();
    if (
      !siteQuery ||
      (lastScraped !== undefined && Date.now() - lastScraped < RECENT_MS)
    ) {
      this.logger.log(`Site query ${siteQueryId} skipped`);
      return;
    }
    const run = await this.runLog.startRun({
      site: this.site,
      kind: 'query',
      cycleId: null,
      jobId: job.id,
      queriesTotal: 1,
      queriesDone: 0,
    });
    await this.execute(run, [siteQuery], job.signal);
  }

  /** Runs the site queries one after another and writes a checkpoint after each one (SR6–SR10). */
  private async execute(
    run: ScrapeRun,
    siteQueries: readonly SiteQuery[],
    signal: AbortSignal,
  ): Promise<void> {
    this.logger.log(
      `Run ${run.id} started: ${run.queriesDone} of ${run.queriesTotal} site queries done`,
    );
    /** The totals of prepare() and of the done site queries. */
    let base = ZERO_TOTALS;
    /** The last totals that progress() gave for the current step. */
    let current = ZERO_TOTALS;
    let step: { siteQuery: SiteQuery; startedAt: Date } | undefined;
    /** The done site queries of the cycle, with the ones of the earlier runs. */
    let queriesDone = run.queriesDone;
    /** The part of the totals of the current step that counts for the run (FF3). */
    let forRun = (totals: RunTotals): RunTotals => totals;
    const context: RunContext = {
      run: { id: run.id, cycleId: run.cycleId, site: this.site },
      signal,
      progress: async (totals) => {
        current = totals;
        await this.runLog.progress(run.id, addTotals(base, forRun(totals)));
      },
    };
    try {
      signal.throwIfAborted();
      const session = this.runner.startRun(this.site, context);
      if (session.prepare) {
        const prepare = session.prepare.bind(session);
        const result = await this.withHeartbeat(run.id, prepare);
        base = addTotals(base, result.totals);
        current = ZERO_TOTALS;
        if (result.outcome === 'blocked') {
          return await this.end(run, this.blocked(result, base), queriesDone);
        }
        await this.runLog.progress(run.id, base);
        forRun = withoutMatches;
      }
      for (const siteQuery of siteQueries) {
        signal.throwIfAborted();
        step = { siteQuery, startedAt: new Date() };
        current = ZERO_TOTALS;
        await this.runLog.startQuery(run.id, siteQuery.id);
        const result = await this.withHeartbeat(run.id, () =>
          session.run(siteQuery),
        );
        if (result.outcome === 'blocked') {
          // No checkpoint: the next cycle runs the site query again (SR9).
          return await this.end(
            run,
            this.blocked(result, addTotals(base, forRun(result.totals))),
            queriesDone,
          );
        }
        base = addTotals(base, forRun(result.totals));
        const done: QueryStep = {
          siteQueryId: siteQuery.id,
          startedAt: step.startedAt,
          totals: result.totals,
        };
        await this.runLog.checkpoint(run.id, done, base);
        queriesDone += 1;
        step = undefined;
      }
      await this.end(run, { status: 'done' }, queriesDone);
    } catch (error) {
      await this.endAfterError(run, error, signal, step, current, queriesDone);
      throw error;
    }
  }

  private blocked(result: RunResult, totals: RunTotals): RunEnd {
    return { status: 'blocked', errorKind: result.errorKind ?? null, totals };
  }

  private async end(
    run: ScrapeRun,
    end: RunEnd,
    queriesDone: number,
  ): Promise<void> {
    await this.runLog.endRun(run.id, end);
    this.logger.log(`Run ${run.id} ended: ${end.status}`);
    await this.sendAlert(run, end, queriesDone);
  }

  /** The alert of the run end. A failed send does not change the end of the run (AL5). */
  private async sendAlert(
    run: ScrapeRun,
    end: RunEnd,
    queriesDone: number,
  ): Promise<void> {
    try {
      const event = await this.alertOf(run, end, queriesDone);
      if (event) await this.alerts.send(event);
    } catch (error) {
      this.log(toAppError(error, { source: 'job', location: this.queue }));
    }
  }

  /** The event of design.md §3 of change 261217-1355 for the end of the run, or `null` (AL5, AL8). */
  private async alertOf(
    run: ScrapeRun,
    end: RunEnd,
    queriesDone: number,
  ): Promise<AlertEvent | null> {
    const of = { site: this.site, cycleId: run.cycleId, runId: run.id };
    if (end.status === 'blocked') {
      return {
        ...of,
        type: 'site.blocked',
        level: 'critical',
        details: end.errorKind ? { errorKind: end.errorKind } : {},
      };
    }
    if (end.status === 'failed') {
      const type = end.errorKind ? FAILED_ALERTS[end.errorKind] : undefined;
      if (!type) return null;
      return {
        ...of,
        type,
        level: 'critical',
        details: {
          ...(end.failedQuery && { siteQueryId: end.failedQuery.siteQueryId }),
          message: end.errorMessage ?? '',
        },
      };
    }
    // A cycle with no site query is not empty: nobody asked for vacancies.
    if (
      end.status !== 'done' ||
      run.cycleId === null ||
      run.queriesTotal === 0
    ) {
      return null;
    }
    if ((await this.runLog.cycleFound(this.site, run.cycleId)) > 0) return null;
    const previousFound = await this.runLog.previousCycleFound(
      this.site,
      run.cycleId,
    );
    if (!previousFound) return null;
    return {
      ...of,
      type: 'cycle.degraded',
      level: 'warning',
      details: { queriesDone, previousFound },
    };
  }

  /** `interrupted` after an abort, else `failed` with the row of the site query (SR9). */
  private async endAfterError(
    run: ScrapeRun,
    error: unknown,
    signal: AbortSignal,
    step: { siteQuery: SiteQuery; startedAt: Date } | undefined,
    current: RunTotals,
    queriesDone: number,
  ): Promise<void> {
    const end: RunEnd = signal.aborted
      ? { status: 'interrupted' }
      : {
          status: 'failed',
          errorKind: errorKindOf(error),
          errorMessage: errorMessageOf(error),
          ...(step && {
            failedQuery: {
              siteQueryId: step.siteQuery.id,
              startedAt: step.startedAt,
              totals: current,
            },
          }),
        };
    try {
      await this.end(run, end, queriesDone);
    } catch (writeError) {
      // The job throws the first error; the queue retries it.
      this.log(toAppError(writeError, { source: 'job', location: this.queue }));
    }
  }

  /** Writes the heartbeat every 60 seconds while `work` runs (SR10). */
  private async withHeartbeat<T>(
    runId: number,
    work: () => Promise<T>,
  ): Promise<T> {
    const timer = setInterval(() => {
      this.runLog
        .heartbeat(runId)
        .catch((error: unknown) =>
          this.log(toAppError(error, { source: 'job', location: this.queue })),
        );
    }, HEARTBEAT_MS);
    try {
      return await work();
    } finally {
      clearInterval(timer);
    }
  }
}

/** The handler of the queue of the site, for the list of worker.module.ts (SR5). */
export function siteJobProvider(site: SiteId): FactoryProvider<JobHandler> {
  return {
    provide: siteQueueName(site),
    useFactory: (
      runLog: RunLogService,
      siteQueries: SiteQueryService,
      runner: SiteQueryRunner,
      alerts: AlertPort,
    ) => new ScrapeSiteJob(site, runLog, siteQueries, runner, alerts),
    inject: [RunLogService, SiteQueryService, SITE_QUERY_RUNNER, ALERT_PORT],
  };
}
