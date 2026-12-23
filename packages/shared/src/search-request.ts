// The search requests of a customer (openspec change 261223-0914, SA7).

/** The limits of a search request. The back app checks them, and the front app checks them in its form. */
export const SEARCH_REQUEST_LIMITS = {
  /** The search requests of one customer. */
  requests: 2,
  keywords: 10,
  excludeWords: 20,
  /** The characters of a keyword or an excluded word. */
  entryLength: 60,
  minSalaryUsd: 1_000_000,
  siteFilters: 30,
} as const;

/** One chosen filter: the stable names of `GET /site-filters`. */
export interface SearchSiteFilter {
  /** A site of the scraper, for example `dou`. */
  site: string;
  name: string;
  value: string;
}

/** The data of the search request endpoints. The body of POST and PUT has no `id`. */
export interface SearchRequest {
  id: number;
  keywords: string[];
  /** A vacancy with one of these words in the title does not show. */
  excludeWords: string[];
  minSalaryUsd: number | null;
  siteFilters: SearchSiteFilter[];
}
