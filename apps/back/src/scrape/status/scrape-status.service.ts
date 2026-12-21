import { Injectable } from '@nestjs/common';
import type {
  ScrapeCycleStatus,
  ScrapeSiteStatus,
  ScrapeStatus,
} from '@repo/shared';
import { parseEnv } from '../../common/config/env.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { SiteId } from '../../site-query/site-query.types.js';
import { isStale } from './run-state.js';

// The status of the scraper for the admin (openspec change 261217-1357, ST2–ST6). It reads
// only PostgreSQL, so it works when the worker is down.

/**
 * The columns of a run that the status gives. No `error_message` and no `job_id` (ST6,
 * SEC-05.5).
 */
const RUN_COLUMNS = {
  id: true,
  kind: true,
  status: true,
  queriesDone: true,
  queriesTotal: true,
  pages: true,
  found: true,
  newCount: true,
  startedAt: true,
  heartbeatAt: true,
  finishedAt: true,
  errorKind: true,
  currentQuery: { select: { keyword: true } },
} as const;

/** The item of a site with no run (ST3). */
function idleSite(site: SiteId): ScrapeSiteStatus {
  return {
    site,
    state: 'idle',
    runId: null,
    kind: null,
    queriesDone: null,
    queriesTotal: null,
    currentQuery: null,
    pages: null,
    found: null,
    newCount: null,
    startedAt: null,
    heartbeatAt: null,
    finishedAt: null,
    durationSeconds: null,
    errorKind: null,
  };
}

@Injectable()
export class ScrapeStatusService {
  /** The enabled sites: the back app needs the value of the worker (ST2). */
  private readonly sites = parseEnv().SCRAPER_SITES;

  constructor(private readonly prisma: PrismaService) {}

  /** The last cycle and the latest run of each enabled site. */
  async status(): Promise<ScrapeStatus> {
    const now = new Date();
    const sites: ScrapeSiteStatus[] = [];
    for (const site of this.sites) {
      sites.push(await this.siteStatus(site, now));
    }
    return { cycle: await this.cycleStatus(now), sites };
  }

  /** The run of the site with the latest start, of any kind (ST3, ST4). */
  private async siteStatus(site: SiteId, now: Date): Promise<ScrapeSiteStatus> {
    const run = await this.prisma.scrapeRun.findFirst({
      where: { site },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      select: RUN_COLUMNS,
    });
    if (!run) return idleSite(site);
    const end = run.finishedAt ?? now;
    return {
      site,
      state: isStale(run, now) ? 'stale' : run.status,
      runId: run.id,
      kind: run.kind,
      queriesDone: run.queriesDone,
      queriesTotal: run.queriesTotal,
      currentQuery: run.currentQuery?.keyword ?? null,
      pages: run.pages,
      found: run.found,
      newCount: run.newCount,
      startedAt: run.startedAt.toISOString(),
      heartbeatAt: run.heartbeatAt.toISOString(),
      finishedAt: run.finishedAt?.toISOString() ?? null,
      durationSeconds: Math.max(
        0,
        Math.floor((end.getTime() - run.startedAt.getTime()) / 1000),
      ),
      errorKind: run.errorKind,
    };
  }

  /** The cycle with the latest slot, or `null` with no cycle (ST5). */
  private async cycleStatus(now: Date): Promise<ScrapeCycleStatus | null> {
    const cycle = await this.prisma.scrapeCycle.findFirst({
      orderBy: { slot: 'desc' },
    });
    if (!cycle) return null;
    // A failed run can still get a retry, so it does not end the cycle.
    const ended = await this.prisma.scrapeRun.findMany({
      where: { cycleId: cycle.id, status: { in: ['done', 'blocked'] } },
      select: { site: true },
    });
    const endedSites = new Set(ended.map((run) => run.site));
    let state: ScrapeCycleStatus['state'] = 'running';
    if (this.sites.every((site) => endedSites.has(site))) state = 'done';
    else if (now.getTime() > cycle.deadlineAt.getTime()) state = 'late';
    return {
      id: cycle.id,
      startedAt: cycle.startedAt.toISOString(),
      deadlineAt: cycle.deadlineAt.toISOString(),
      state,
    };
  }
}
