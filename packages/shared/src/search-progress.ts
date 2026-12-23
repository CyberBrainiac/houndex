/** `searching`: a search of the site runs or waits. `failed`: the last search did not work. */
export type SearchState = 'searching' | 'done' | 'failed';

/**
 * The search on one site for the search requests of a customer: an item of
 * `GET /search-progress` (openspec change 261223-1516).
 */
export interface SiteSearchProgress {
  /** For example `djinni`. */
  site: string;
  state: SearchState;
  /** The site queries with fresh data. */
  queriesDone: number;
  /** The site queries of the active search requests, each one time. */
  queriesTotal: number;
}
