import type { SiteId, SiteQuery } from '../../site-query/site-query.types.js';
import type { PostingDraft } from './posting-draft.js';

// The port between the engine and the vacancy ingest (openspec change 261217-1331, EN12).
// The ingest owns the database rules of the postings.

/** The state of a saved draft. */
export type DraftState = 'new' | 'changed' | 'unchanged';

export interface FeedMatch {
  readonly found: number;
  readonly newCount: number;
}

export interface VacancySink {
  /** The external IDs of the list that need a vacancy page. */
  needDetail(
    site: SiteId,
    externalIds: readonly string[],
  ): Promise<Set<string>>;
  /**
   * Saves the drafts of a page. `siteQueryId` is `null` for a feed. Gives the state of each
   * draft, in the order of `drafts`.
   */
  save(
    site: SiteId,
    siteQueryId: number | null,
    drafts: readonly PostingDraft[],
  ): Promise<DraftState[]>;
  /** The local match of a feed site query. `newSince` is the start of `prepare()`. */
  matchFeed(
    site: SiteId,
    siteQuery: SiteQuery,
    newSince: Date,
  ): Promise<FeedMatch>;
}

/** The token of the VacancySink. The change of the vacancy ingest binds the real sink. */
export const VACANCY_SINK = Symbol('VACANCY_SINK');
