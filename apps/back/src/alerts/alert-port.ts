import type { SiteId } from '../site-query/site-query.types.js';

// The port of the alerts of the worker (openspec change 261217-1355, AL1, AL3). A job knows
// only the port; AlertEmailJob sends the rows of the outbox to the developer
// (openspec change 261229-1509).

/** The events of design.md §3. A later change adds its event here. */
export type AlertType =
  | 'site.blocked'
  | 'parser.layout_changed'
  | 'parser.list_not_found'
  | 'cycle.degraded'
  | 'job.dead'
  // The stale check (openspec change 261217-1357, ST7).
  | 'job.stale'
  // The email digest (openspec change 261226-1415, ED6).
  | 'email.stopped';

export type AlertLevel = 'critical' | 'warning';

/** One alert. `details` is flat and has no private data (AL8). */
export interface AlertEvent {
  readonly type: AlertType;
  readonly level: AlertLevel;
  readonly site: SiteId | null;
  readonly cycleId: number | null;
  readonly runId: number | null;
  /** The singleton key of a job, for an event of a job with no run (`job.dead`). */
  readonly jobKey?: string;
  readonly details: Readonly<Record<string, string | number>>;
}

export interface AlertPort {
  /** Saves the event one time for its dedup key (AL2). */
  send(event: AlertEvent): Promise<void>;
}

export const ALERT_PORT = Symbol('ALERT_PORT');

/**
 * One event of a type for a site in a job, a cycle or a query run (AL3), for example
 * `site.blocked|dou|cycle-5`. An event with no job, no cycle and no run is a bug.
 */
export function alertDedupKey(event: AlertEvent): string {
  const base = `${event.type}|${event.site ?? '-'}`;
  if (event.jobKey !== undefined) return `${base}|job-${event.jobKey}`;
  if (event.cycleId !== null) return `${base}|cycle-${event.cycleId}`;
  if (event.runId !== null) return `${base}|run-${event.runId}`;
  throw new Error(`Alert ${event.type} has no job, no cycle and no run`);
}
