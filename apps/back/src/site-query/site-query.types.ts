import { Site } from '../generated/prisma/enums.js';

// The types of the site queries (openspec change 261217-1324).

export type { SiteQuery } from '../generated/prisma/client.js';

/** A site of the scraper: a value of the Prisma enum `Site` (SQ1). */
export type SiteId = Site;

/** All sites of the scraper, in the order of the enum `Site` (SQ1). */
export const SITE_IDS: readonly SiteId[] = Object.values(Site);

/** One filter of a site, for example `{ name: 'exp', value: '1-3' }`. */
export interface SiteFilter {
  readonly name: string;
  readonly value: string;
}

/** The fields of a site query before or after `normalize()`. */
export interface SiteQueryDraft {
  readonly site: SiteId;
  readonly keyword: string;
  readonly filters: readonly SiteFilter[];
}

/** A draft out of the limits of SQ4. The message names the field, never its value (SEC-03.10). */
export class SiteQueryError extends Error {
  override name = 'SiteQueryError';

  constructor(
    readonly field: 'site' | 'keyword' | 'filters',
    rule: string,
  ) {
    super(`Wrong site query: ${field} ${rule}`);
  }
}
