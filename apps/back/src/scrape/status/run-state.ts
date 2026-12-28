import type { ScrapeRun } from '../../generated/prisma/client.js';
import { SITE_EXPIRE_SECONDS } from '../scrape-queues.js';

// The stale run (openspec change 261217-1357, ST4). The status endpoint and the stale check
// use the same rule. It is computed on read: the worker that must write a state is the one
// that stopped.

/** Three heartbeat intervals of 60 s (openspec change 261217-1325, SR10). */
export const STALE_AFTER_SECONDS = 180;

/** The fields of a run that the rule reads. */
export type RunTimes = Pick<ScrapeRun, 'status' | 'startedAt' | 'heartbeatAt'>;

/**
 * True for a `running` run with a heartbeat older than 180 s, or a start older than the time
 * limit of the site job.
 */
export function isStale(run: RunTimes, now: Date): boolean {
  if (run.status !== 'running') return false;
  const secondsSince = (time: Date) => (now.getTime() - time.getTime()) / 1000;
  return (
    secondsSince(run.heartbeatAt) > STALE_AFTER_SECONDS ||
    secondsSince(run.startedAt) > SITE_EXPIRE_SECONDS
  );
}
