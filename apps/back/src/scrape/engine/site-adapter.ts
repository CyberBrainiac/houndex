import type { z } from 'zod';
import type { AllowedHost, SafeResponse } from '../../common/outbound/index.js';
import type { SiteParam } from '../../site-filter/site-params.js';
import type { SiteId, SiteQuery } from '../../site-query/site-query.types.js';
import type { ScrapeRequest } from '../scrape-fetcher.js';
import type { PostingDraftInput } from './posting-draft.js';

// The contract of a site adapter (openspec change 261217-1331, EN1, design.md §2).
// A new site adds one adapter file, its fixtures, its host in ALLOWED_HOSTS and its entry in
// SITE_ADAPTERS (scrape.module.ts). The engine is the same for each site.

/** One request of a page: a GET of the URL. The engine adds the bot headers (EN4). */
export type RequestSpec = ScrapeRequest;

/** The cursor of the next page, for example a page number as text. */
export type Cursor = string;

/** The result of `parseList()`. */
export interface ListPage {
  /** The list container is on the page. */
  readonly listFound: boolean;
  /** The empty-result marker is on the page. */
  readonly empty: boolean;
  /** The raw cards: the engine checks each one with `cardSchema`. */
  readonly cards: readonly unknown[];
  /** The cursor of the next page, or `null` on the last page. */
  readonly nextCursor: Cursor | null;
}

/** The fields of a vacancy page: they fill the empty fields of the draft (EN9). */
export type DetailFields = Partial<
  Omit<PostingDraftInput, 'site' | 'externalId' | 'url' | 'raw' | 'promoted'>
>;

/** The vacancy page of a site. */
export interface DetailAdapter {
  /** The media types that a vacancy page can have. */
  readonly contentTypes: readonly string[];
  /** The request of the vacancy page of a draft, from its `url`. */
  request(url: string): RequestSpec;
  parse(response: SafeResponse): DetailFields;
}

interface BaseAdapter<Card> {
  readonly site: SiteId;
  /** The allowed host of the site, with `maxConcurrent: 1` and the interval of the site. */
  readonly host: AllowedHost;
  /** The media types that a list response can have, in lower case. */
  readonly contentTypes: readonly string[];
  parseList(response: SafeResponse): ListPage;
  /** The zod schema of one raw card: it keeps only the declared fields (SEC-08.5). */
  readonly cardSchema: z.ZodType<Card>;
  /** The draft of a valid card. The engine checks it with `postingDraftSchema` (EN2). */
  toPosting(card: Card): PostingDraftInput;
  readonly detail?: DetailAdapter;
  /** True for the own captcha or login page of the site. */
  detectBlock?(response: SafeResponse): boolean;
}

/** A site with a keyword search: one page loop for each site query. */
export interface SearchAdapter<Card = unknown> extends BaseAdapter<Card> {
  readonly mode: 'search';
  /**
   * The request of one result page. `cursor` is `null` for the first page. The adapter appends
   * `params` to its own parameters (openspec change 261223-0913, FR3, FR4).
   */
  listRequest(
    siteQuery: SiteQuery,
    cursor: Cursor | null,
    params: readonly SiteParam[],
  ): RequestSpec;
}

/** A site with a feed: one read of the feed in a run, and a local match (EN11). */
export interface FeedAdapter<Card = unknown> extends BaseAdapter<Card> {
  readonly mode: 'feed';
  /** The request of one feed page. `since` is `null` for the first run of the site. */
  feedRequest(cursor: Cursor | null, since: Date | null): RequestSpec;
}

export type SiteAdapter<Card = any> = SearchAdapter<Card> | FeedAdapter<Card>;
