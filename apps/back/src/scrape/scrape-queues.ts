import type {
  JobQueueOptions,
  QueueDefinition,
} from '../common/queue/job-handler.js';
import type { SiteId } from '../site-query/site-query.types.js';

// The queues of the scraper (openspec change 261217-1325, SR3, SR4).

export const CYCLE_QUEUE = 'scrape-cycle';
/** The start hours of a scheduled cycle, Kyiv time, the earliest first (MVP-04). */
export const CYCLE_HOURS = [10, 18] as const;
export const CYCLE_SCHEDULE = `0 ${CYCLE_HOURS.join(',')} * * *`;
export const CYCLE_QUEUE_OPTIONS: JobQueueOptions = {
  retryLimit: 2,
  retryDelay: 60,
};

/**
 * The dead-letter queue of the site queues: pg-boss moves a site job that used all its
 * retries here, with its data (openspec change 261217-1355, AL6).
 */
export const SCRAPE_DEAD_QUEUE = 'scrape-dead';
export const SCRAPE_DEAD_QUEUE_OPTIONS: JobQueueOptions = { retryLimit: 0 };

/**
 * The time limit of a site job. A run that started earlier is stale
 * (openspec change 261217-1357, ST4).
 */
export const SITE_EXPIRE_SECONDS = 7200;

/**
 * One queued and one active job for each key. A site job can run 20–40 minutes: more than
 * the default expiration of 15 minutes (SR4).
 */
export const SITE_QUEUE_OPTIONS: JobQueueOptions = {
  policy: 'stately',
  retryLimit: 2,
  retryDelay: 120,
  expireInSeconds: SITE_EXPIRE_SECONDS,
  heartbeatSeconds: 60,
  deadLetter: SCRAPE_DEAD_QUEUE,
};

/** The data of a cycle job of a site. */
export interface CycleJobData {
  readonly kind: 'cycle';
  readonly site: SiteId;
  readonly cycleId: number;
}

/** The data of a query job: one new site query (SR11). */
export interface QueryJobData {
  readonly kind: 'query';
  readonly site: SiteId;
  readonly siteQueryId: number;
}

export type SiteJobData = CycleJobData | QueryJobData;

/** The queue of the site, for example `scrape-site-dou`. */
export function siteQueueName(site: SiteId): string {
  return `scrape-site-${site}`;
}

/**
 * The queues of the sites with their options. The dead-letter queue comes first: pg-boss
 * makes a queue with a dead-letter queue only when that queue exists (AL6).
 */
export function siteQueueDefinitions(
  sites: readonly SiteId[],
): QueueDefinition[] {
  return [
    { queue: SCRAPE_DEAD_QUEUE, queueOptions: SCRAPE_DEAD_QUEUE_OPTIONS },
    ...sites.map((site) => ({
      queue: siteQueueName(site),
      queueOptions: SITE_QUEUE_OPTIONS,
    })),
  ];
}
