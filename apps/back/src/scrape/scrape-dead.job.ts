import { Inject, Injectable } from '@nestjs/common';
import { ALERT_PORT } from '../alerts/alert-port.js';
import type { AlertPort } from '../alerts/alert-port.js';
import type { JobContext, JobHandler } from '../common/queue/job-handler.js';
import { SITE_IDS } from '../site-query/site-query.types.js';
import {
  SCRAPE_DEAD_QUEUE,
  SCRAPE_DEAD_QUEUE_OPTIONS,
} from './scrape-queues.js';
import type { SiteJobData } from './scrape-queues.js';

/** A site job that pg-boss moved here, with data that our code wrote. */
function isSiteJobData(data: unknown): data is SiteJobData {
  const value = data as Partial<SiteJobData> | null;
  return (
    typeof value?.site === 'string' &&
    (SITE_IDS as readonly string[]).includes(value.site) &&
    ((value.kind === 'cycle' && Number.isInteger(value.cycleId)) ||
      (value.kind === 'query' && Number.isInteger(value.siteQueryId)))
  );
}

/**
 * The job of the dead-letter queue: it sends `job.dead` for each site job that used all its
 * retries (openspec change 261217-1355, AL6).
 */
@Injectable()
export class ScrapeDeadJob implements JobHandler<SiteJobData> {
  readonly queue = SCRAPE_DEAD_QUEUE;
  readonly queueOptions = SCRAPE_DEAD_QUEUE_OPTIONS;

  constructor(@Inject(ALERT_PORT) private readonly alerts: AlertPort) {}

  async handle(job: JobContext<SiteJobData>): Promise<void> {
    const data: unknown = job.data;
    if (!isSiteJobData(data)) {
      throw new Error('The dead job has no data of a site job');
    }
    // The singleton key of the site job: one alert for each cycle or site query (AL3).
    await this.alerts.send(
      data.kind === 'cycle'
        ? {
            type: 'job.dead',
            level: 'critical',
            site: data.site,
            cycleId: data.cycleId,
            runId: null,
            jobKey: `cycle-${data.cycleId}`,
            details: { kind: 'cycle', cycleId: data.cycleId },
          }
        : {
            type: 'job.dead',
            level: 'critical',
            site: data.site,
            cycleId: null,
            runId: null,
            jobKey: `query-${data.siteQueryId}`,
            details: { kind: 'query', siteQueryId: data.siteQueryId },
          },
    );
  }
}
