import { Inject, Injectable } from '@nestjs/common';
import { ALERT_PORT } from '../alerts/alert-port.js';
import type { AlertPort } from '../alerts/alert-port.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type {
  JobHandler,
  JobQueueOptions,
} from '../common/queue/job-handler.js';
import { isStale } from './status/run-state.js';

export const STALE_CHECK_QUEUE = 'scrape-stale-check';
/** Every 5 minutes, Kyiv time. */
export const STALE_CHECK_SCHEDULE = '*/5 * * * *';
/** The next check runs in 5 minutes: no retry. */
export const STALE_CHECK_QUEUE_OPTIONS: JobQueueOptions = { retryLimit: 0 };

/**
 * Sends `job.stale` for each stale run (openspec change 261217-1357, ST7). It does not change
 * a run: the next retry of the site job sets it to `interrupted` (openspec change 261217-1325,
 * SR6). The outbox keeps one event for each site in a cycle, or for each query run.
 */
@Injectable()
export class StaleCheckJob implements JobHandler {
  readonly queue = STALE_CHECK_QUEUE;
  readonly queueOptions = STALE_CHECK_QUEUE_OPTIONS;
  readonly schedule = STALE_CHECK_SCHEDULE;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ALERT_PORT) private readonly alerts: AlertPort,
  ) {}

  async handle(): Promise<void> {
    const now = new Date();
    const running = await this.prisma.scrapeRun.findMany({
      where: { status: 'running' },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        site: true,
        cycleId: true,
        status: true,
        startedAt: true,
        heartbeatAt: true,
        queriesDone: true,
        queriesTotal: true,
      },
    });
    for (const run of running.filter((item) => isStale(item, now))) {
      await this.alerts.send({
        type: 'job.stale',
        level: 'critical',
        site: run.site,
        cycleId: run.cycleId,
        runId: run.id,
        details: {
          queriesDone: run.queriesDone,
          queriesTotal: run.queriesTotal,
          heartbeatAt: run.heartbeatAt.toISOString(),
        },
      });
    }
  }
}
