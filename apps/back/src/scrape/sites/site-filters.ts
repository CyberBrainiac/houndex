import type { SiteId, SiteQuery } from '../../site-query/site-query.types.js';
import { ScrapeError } from '../errors/scrape.error.js';

// The filters of the search adapters (openspec changes 261217-1343, DO3; 261217-1344, DJ3).
// The filter table of each site comes with the search requests of the users (MVP-07).

/** The name of a stored filter, or `unknown` for a value that is not a filter. */
function filterName(filter: unknown): string {
  if (typeof filter !== 'object' || filter === null) return 'unknown';
  const name = (filter as { name?: unknown }).name;
  return typeof name === 'string' ? name : 'unknown';
}

/**
 * Throws a `ScrapeError` of the kind `internal` for a site query with a filter: a silent skip
 * of a filter gives wrong results.
 */
export function refuseFilters(
  site: SiteId,
  siteQuery: Pick<SiteQuery, 'filters'>,
): void {
  const { filters } = siteQuery;
  if (Array.isArray(filters) && filters.length === 0) return;
  const first: unknown = Array.isArray(filters) ? filters[0] : filters;
  throw new ScrapeError(
    'internal',
    `Filter ${filterName(first)} is not supported by ${site}`,
  );
}
