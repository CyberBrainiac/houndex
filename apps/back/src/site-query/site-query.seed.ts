import type { SiteQueryService } from './site-query.service.js';
import { SITE_IDS } from './site-query.types.js';

// The pinned test site queries (openspec change 261217-1324, SQ7).

/** The keywords that the research found on all sites. */
const TEST_KEYWORDS = ['node.js', 'react', 'qa'] as const;

/** Pins the test site queries of each site. A second run changes no row. Returns their number. */
export async function seedSiteQueries(
  service: SiteQueryService,
): Promise<number> {
  let count = 0;
  for (const site of SITE_IDS) {
    for (const keyword of TEST_KEYWORDS) {
      await service.pin({ site, keyword, filters: [] });
      count += 1;
    }
  }
  return count;
}
