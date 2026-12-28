import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type {
  RunKind,
  RunStatus,
  ScrapeRun,
} from '../generated/prisma/client.js';
import type { SiteId } from '../site-query/site-query.types.js';
import type { RunTotals } from './site-query-runner.js';

// The run log of the site jobs: scrape_run and scrape_run_query
// (openspec change 261217-1325, SR6, SR7, SR9, SR10). Each time column gets the clock of
// the worker.

export interface NewRun {
  readonly site: SiteId;
  readonly kind: RunKind;
  readonly cycleId: number | null;
  readonly jobId: string;
  readonly queriesTotal: number;
  /** The site queries that an earlier run of the same cycle has done. */
  readonly queriesDone: number;
}

/** One site query: its start and its totals. */
export interface QueryStep {
  readonly siteQueryId: number;
  readonly startedAt: Date;
  readonly totals: RunTotals;
}

export interface RunEnd {
  readonly status: Exclude<RunStatus, 'running'>;
  readonly errorKind?: string | null;
  readonly errorMessage?: string | null;
  /** The totals of the run at the end, when the last progress() did not write them. */
  readonly totals?: RunTotals;
  /** The site query that threw: it gets a `failed` row (SR9). */
  readonly failedQuery?: QueryStep;
}

/** The columns of the totals: a runner can give an object with more fields. */
function totalColumns(totals: RunTotals): RunTotals {
  return {
    pages: totals.pages,
    requests: totals.requests,
    found: totals.found,
    newCount: totals.newCount,
  };
}

@Injectable()
export class RunLogService {
  constructor(private readonly prisma: PrismaService) {}

  /** Sets the running runs of the same site and cycle, or of the same job, to `interrupted` (SR6, SR11). */
  async interruptRunning(
    where: { site: SiteId; cycleId: number } | { jobId: string },
  ): Promise<number> {
    const { count } = await this.prisma.scrapeRun.updateMany({
      where: { ...where, status: 'running' },
      data: {
        status: 'interrupted',
        finishedAt: new Date(),
        currentQueryId: null,
      },
    });
    return count;
  }

  /** The site queries that a run of the same site and cycle has done (SR6). */
  async doneQueryIds(site: SiteId, cycleId: number): Promise<Set<number>> {
    const rows = await this.prisma.scrapeRunQuery.findMany({
      where: { status: 'done', run: { site, cycleId } },
      select: { siteQueryId: true },
    });
    return new Set(rows.map((row) => row.siteQueryId));
  }

  /**
   * The start of the last `done` run of the site, or `null`. A feed site reads its feed since
   * this time (openspec change 261217-1331, EN11).
   */
  async lastDoneStartedAt(site: SiteId): Promise<Date | null> {
    const run = await this.prisma.scrapeRun.findFirst({
      where: { site, status: 'done' },
      orderBy: { startedAt: 'desc' },
      select: { startedAt: true },
    });
    return run?.startedAt ?? null;
  }

  /**
   * The `found` of all runs of the site in the cycle: a retry run that does only the last
   * site queries does not make an empty cycle (openspec change 261217-1355, AL5).
   */
  async cycleFound(site: SiteId, cycleId: number): Promise<number> {
    const { _sum } = await this.prisma.scrapeRun.aggregate({
      where: { site, cycleId },
      _sum: { found: true },
    });
    return _sum.found ?? 0;
  }

  /**
   * The `found` of all runs of the site in the last cycle before `cycleId` that has a `done`
   * cycle run of the site, or `null` when there is no such cycle (AL5).
   */
  async previousCycleFound(
    site: SiteId,
    cycleId: number,
  ): Promise<number | null> {
    const previous = await this.prisma.scrapeRun.findFirst({
      where: { site, kind: 'cycle', status: 'done', cycleId: { lt: cycleId } },
      orderBy: { cycleId: 'desc' },
      select: { cycleId: true },
    });
    if (previous?.cycleId == null) return null;
    return this.cycleFound(site, previous.cycleId);
  }

  /** A new `running` run. */
  startRun(run: NewRun): Promise<ScrapeRun> {
    const now = new Date();
    return this.prisma.scrapeRun.create({
      data: { ...run, status: 'running', startedAt: now, heartbeatAt: now },
    });
  }

  /** The site query that runs now. */
  async startQuery(runId: number, siteQueryId: number): Promise<void> {
    await this.prisma.scrapeRun.update({
      where: { id: runId },
      data: { currentQueryId: siteQueryId, heartbeatAt: new Date() },
    });
  }

  /** The totals of the run and the heartbeat (SR10). */
  async progress(runId: number, runTotals: RunTotals): Promise<void> {
    await this.prisma.scrapeRun.update({
      where: { id: runId },
      data: { ...totalColumns(runTotals), heartbeatAt: new Date() },
    });
  }

  /** The heartbeat only (SR10). */
  async heartbeat(runId: number): Promise<void> {
    await this.prisma.scrapeRun.update({
      where: { id: runId },
      data: { heartbeatAt: new Date() },
    });
  }

  /**
   * The checkpoint of a done site query, in one transaction: its row, the progress and
   * totals of the run, and `last_scraped_at` (SR7, SEC-10.4).
   */
  async checkpoint(
    runId: number,
    step: QueryStep,
    runTotals: RunTotals,
  ): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.scrapeRunQuery.create({
        data: {
          runId,
          siteQueryId: step.siteQueryId,
          status: 'done',
          ...totalColumns(step.totals),
          startedAt: step.startedAt,
          finishedAt: now,
        },
      }),
      this.prisma.scrapeRun.update({
        where: { id: runId },
        data: {
          queriesDone: { increment: 1 },
          ...totalColumns(runTotals),
          currentQueryId: null,
          heartbeatAt: now,
        },
      }),
      this.prisma.siteQuery.update({
        where: { id: step.siteQueryId },
        data: { lastScrapedAt: now },
      }),
    ]);
  }

  /** The end state of the run, with the `failed` row of a site query in the same transaction (SR9). */
  async endRun(runId: number, end: RunEnd): Promise<void> {
    const now = new Date();
    const run = this.prisma.scrapeRun.update({
      where: { id: runId },
      data: {
        status: end.status,
        finishedAt: now,
        currentQueryId: null,
        errorKind: end.errorKind ?? null,
        errorMessage: end.errorMessage ?? null,
        ...(end.totals && totalColumns(end.totals)),
      },
    });
    const failed = end.failedQuery;
    if (!failed) {
      await run;
      return;
    }
    await this.prisma.$transaction([
      this.prisma.scrapeRunQuery.create({
        data: {
          runId,
          siteQueryId: failed.siteQueryId,
          status: 'failed',
          ...totalColumns(failed.totals),
          startedAt: failed.startedAt,
          finishedAt: now,
        },
      }),
      run,
    ]);
  }
}
