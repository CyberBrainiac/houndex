import type { SearchRequest } from '@repo/shared';
import { SITE_IDS } from '../site-query/site-query.types.js';
import type { SiteQueryDraft } from '../site-query/site-query.types.js';

/** The fields that a customer saves. */
export type SearchRequestFields = Omit<SearchRequest, 'id'>;

/**
 * One site query draft for each pair of site and keyword, with the filters of this site. The
 * excluded words and the salary stay in the search request (openspec change 261223-0914, SA1).
 */
export function splitSearchRequest({
  keywords,
  siteFilters,
}: SearchRequestFields): SiteQueryDraft[] {
  return SITE_IDS.flatMap((site) => {
    const filters = siteFilters
      .filter((filter) => filter.site === site)
      .map(({ name, value }) => ({ name, value }));
    return keywords.map((keyword) => ({ site, keyword, filters }));
  });
}
