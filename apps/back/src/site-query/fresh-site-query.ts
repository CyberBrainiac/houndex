import type { SiteQuery } from './site-query.types.js';

/** The longest time between two cycles: 18:00 to 10:00. */
const FRESH_MS = 16 * 3_600_000;

/**
 * True when the site query has the data of the last cycle, so a new search is not necessary
 * (openspec changes 261223-0914, SA11; 261223-1516, PG3).
 */
export function isFreshSiteQuery(
  { lastScrapedAt }: Pick<SiteQuery, 'lastScrapedAt'>,
  now: Date,
): boolean {
  if (lastScrapedAt === null) return false;
  return now.getTime() - lastScrapedAt.getTime() < FRESH_MS;
}
