import { Inject, Injectable, Logger } from '@nestjs/common';
import { parseEnv } from '../../common/config/env.js';
import type { SafeResponse } from '../../common/outbound/index.js';
import { SiteFilterService } from '../../site-filter/site-filter.service.js';
import type {
  SiteFilter,
  SiteId,
  SiteQuery,
} from '../../site-query/site-query.types.js';
import type { ResponseExpectation } from '../errors/classify-response.js';
import { pathOf, ScrapeError } from '../errors/scrape.error.js';
import { RunLogService } from '../run-log.service.js';
import { SavedPagesService } from '../saved-pages.service.js';
import { SAFE_FETCH, ScrapeFetcher } from '../scrape-fetcher.js';
import type { SafeFetchFn } from '../scrape-fetcher.js';
import { ZERO_TOTALS } from '../site-query-runner.js';
import type {
  RunContext,
  RunResult,
  RunSession,
  RunTotals,
  SiteQueryRunner,
} from '../site-query-runner.js';
import { SnapshotService } from '../snapshot.service.js';
import { AdapterRegistry } from './adapter-registry.js';
import { botUserAgent } from './bot-identity.js';
import { postingDraftSchema } from './posting-draft.js';
import type { PostingDraft, PostingDraftInput } from './posting-draft.js';
import type {
  Cursor,
  DetailAdapter,
  DetailFields,
  RequestSpec,
  SiteAdapter,
} from './site-adapter.js';
import { feedStopReason, stopReason } from './stop-rules.js';
import type { PageOutcome, StopReason } from './stop-rules.js';
import { VACANCY_SINK } from './vacancy-sink.js';
import type { DraftState, VacancySink } from './vacancy-sink.js';

// The scrape engine: one code for the site queries of each site
// (openspec change 261217-1331, EN5–EN14, design.md §3).

/** More bad cards than this share make a page a layout change (EN8). */
const BAD_CARD_SHARE = 0.2;
/** A query run reads a feed since the start of the last done run minus this time (EN11). */
const FEED_SINCE_MARGIN_MS = 10 * 60_000;

interface EngineDeps {
  readonly sink: VacancySink;
  readonly snapshots: SnapshotService;
  readonly runLog: RunLogService;
  readonly safeFetch: SafeFetchFn;
  readonly siteFilters: SiteFilterService;
  readonly savedPages: SavedPagesService;
  readonly userAgent: string;
}

/** The pages of one site query, or of the feed in `prepare()`. */
interface PageTarget {
  /** The site query ID for the log, `null` for the feed. */
  readonly siteQueryId: number | null;
  readonly keyword: string | null;
  /** The stop rule after each page (EN7; openspec change 261229-1507, FF2). */
  stop(page: Omit<PageOutcome, 'known' | 'now'>): StopReason | null;
  request(cursor: Cursor | null): RequestSpec;
}

/** One read page: its valid drafts and their states. */
interface PageRead {
  readonly status: number;
  readonly empty: boolean;
  readonly drafts: readonly PostingDraft[];
  readonly states: readonly DraftState[];
  readonly nextCursor: Cursor | null;
}

/** True for null, an empty text or an empty array: a field that a vacancy page can fill. */
function isEmpty(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  );
}

/** The draft with its empty fields filled from the vacancy page (EN9). */
function fillEmpty(
  draft: PostingDraft,
  fields: DetailFields,
): PostingDraftInput {
  const result: Record<string, unknown> = { ...draft };
  for (const [key, value] of Object.entries(fields)) {
    if (!Object.hasOwn(result, key)) continue;
    if (isEmpty(result[key]) && !isEmpty(value)) result[key] = value;
  }
  return result as PostingDraftInput;
}

/** The type of an error for the log: never its message (SEC-10.6). */
function kindOf(error: unknown): string {
  return error instanceof ScrapeError ? error.kind : 'internal';
}

/** The state of one run of a site: the fetcher, the block and the start of `prepare()`. */
class EngineSession {
  private readonly fetcher: ScrapeFetcher;
  private readonly logger: Logger;
  private readonly draftSchema: ReturnType<typeof postingDraftSchema>;
  private readonly listExpect: ResponseExpectation & { kind: 'list' };
  private blocked = false;
  private prepareStartedAt: Date | null = null;
  private queryId: number | null = null;

  constructor(
    private readonly adapter: SiteAdapter,
    private readonly context: RunContext,
    private readonly deps: EngineDeps,
  ) {
    this.logger = new Logger(adapter.site);
    // One fetcher for the run: the retry budget and the pace cover all site queries (EN5).
    this.fetcher = new ScrapeFetcher({
      fetch: this.fetchAndSave,
      signal: context.signal,
      headers: { 'user-agent': deps.userAgent },
      onRetry: (info) =>
        this.logger.warn({
          event: 'retry',
          site: adapter.site,
          queryId: this.queryId,
          errorKind: info.kind,
          attempt: info.attempt,
          delayMs: info.delayMs,
        }),
    });
    this.draftSchema = postingDraftSchema(adapter.host.host);
    this.listExpect = {
      kind: 'list',
      contentTypes: adapter.contentTypes,
      ...this.blockCheck(),
    };
  }

  /**
   * Each response of the site goes to the saved pages, also a retry, an error and a block
   * (openspec change 261223-1517, PF5). A failed write does not stop the run (PF7).
   */
  private readonly fetchAndSave: SafeFetchFn = async (url, options) => {
    const response = await this.deps.safeFetch(url, options);
    try {
      await this.deps.savedPages.save(this.context.run, this.queryId, response);
    } catch (error) {
      this.logger.warn({
        event: 'saved-page',
        site: this.adapter.site,
        queryId: this.queryId,
        path: pathOf(response.url),
        message: `Page not saved: ${(error as NodeJS.ErrnoException).code ?? 'error'}`,
      });
    }
    return response;
  };

  /**
   * Feed mode: reads the feed one time, with no site query (EN11). A cycle run reads the whole
   * feed, a query run only the changes since the last done run (openspec change 261229-1507, FF1).
   */
  async prepare(): Promise<RunResult> {
    this.prepareStartedAt = new Date();
    const adapter = this.adapter;
    if (adapter.mode !== 'feed')
      return { outcome: 'done', totals: ZERO_TOTALS };
    if (this.blocked) return this.blockedResult(ZERO_TOTALS);
    const last =
      this.context.run.cycleId === null
        ? await this.deps.runLog.lastDoneStartedAt(adapter.site)
        : null;
    const since = last ? new Date(last.getTime() - FEED_SINCE_MARGIN_MS) : null;
    return this.readPages({
      siteQueryId: null,
      keyword: null,
      stop: feedStopReason,
      request: (cursor) => adapter.feedRequest(cursor, since),
    });
  }

  /** Search mode: the page loop of the site query. Feed mode: the local match (EN6, EN11). */
  async run(siteQuery: SiteQuery): Promise<RunResult> {
    if (this.blocked) return this.blockedResult(ZERO_TOTALS);
    const adapter = this.adapter;
    if (adapter.mode === 'feed') return this.matchFeed(siteQuery);
    // One read for all pages of the search (openspec change 261223-0913, FR3).
    const params = await this.deps.siteFilters.paramsOf(
      adapter.site,
      siteQuery.filters as unknown as SiteFilter[],
    );
    return this.readPages({
      siteQueryId: siteQuery.id,
      keyword: siteQuery.keyword,
      stop: (page) =>
        stopReason({
          ...page,
          known: siteQuery.lastScrapedAt !== null,
          now: new Date(),
        }),
      request: (cursor) => adapter.listRequest(siteQuery, cursor, params),
    });
  }

  /** A feed site query sends no request: the sink matches the postings of the feed. */
  private async matchFeed(siteQuery: SiteQuery): Promise<RunResult> {
    this.context.signal.throwIfAborted();
    const started = Date.now();
    const match = await this.deps.sink.matchFeed(
      this.adapter.site,
      siteQuery,
      this.prepareStartedAt ?? new Date(),
    );
    this.logger.log({
      event: 'query-end',
      site: this.adapter.site,
      queryId: siteQuery.id,
      pages: 0,
      found: match.found,
      new: match.newCount,
      ms: Date.now() - started,
    });
    return {
      outcome: 'done',
      totals: { ...ZERO_TOTALS, found: match.found, newCount: match.newCount },
    };
  }

  /** The page loop of design.md §3 with the stop rules (EN6, EN7, EN13). */
  private async readPages(target: PageTarget): Promise<RunResult> {
    const { signal } = this.context;
    const site = this.adapter.site;
    const started = Date.now();
    const requestsBefore = this.fetcher.requests;
    const counts = { pages: 0, found: 0, newCount: 0 };
    const totals = (): RunTotals => ({
      ...counts,
      requests: this.fetcher.requests - requestsBefore,
    });
    const requested = new Set<string>();
    this.queryId = target.siteQueryId;
    this.logger.log({
      event: 'query-start',
      site,
      runId: this.context.run.id,
      queryId: target.siteQueryId,
      keyword: target.keyword,
    });
    let stop: string = 'last-page';
    try {
      let cursor: Cursor | null = null;
      for (;;) {
        signal.throwIfAborted();
        const request = target.request(cursor);
        if (requested.has(request.url)) {
          // The loop guard: a parse bug must not read the same pages again (EN7).
          this.logger.warn({
            event: 'loop',
            site,
            queryId: target.siteQueryId,
            path: pathOf(request.url),
          });
          stop = 'loop';
          break;
        }
        requested.add(request.url);
        const pageStarted = Date.now();
        const page = await this.readPage(request, target);
        const newOnPage = page.states.filter((state) => state === 'new').length;
        counts.pages += 1;
        counts.found += page.drafts.length;
        counts.newCount += newOnPage;
        this.logger.log({
          event: 'page',
          site,
          queryId: target.siteQueryId,
          page: counts.pages,
          status: page.status,
          ms: Date.now() - pageStarted,
          cards: page.drafts.length,
          new: newOnPage,
        });
        await this.context.progress(totals());
        const reason = page.empty
          ? 'empty'
          : target.stop({
              nextCursor: page.nextCursor,
              drafts: page.drafts,
              states: page.states,
            });
        if (reason) {
          stop = reason;
          break;
        }
        cursor = page.nextCursor;
      }
    } catch (error) {
      return this.afterError(error, target, totals());
    }
    this.logger.log({
      event: 'query-end',
      site,
      queryId: target.siteQueryId,
      pages: counts.pages,
      found: counts.found,
      new: counts.newCount,
      ms: Date.now() - started,
      stop,
    });
    return { outcome: 'done', totals: totals() };
  }

  /** One result page: the request, the list check, the cards, the vacancy pages and the sink. */
  private async readPage(
    request: RequestSpec,
    target: PageTarget,
  ): Promise<PageRead> {
    let response = await this.fetcher.fetch(request, this.listExpect);
    let list = this.adapter.parseList(response);
    if (!list.listFound && !list.empty) {
      // One more request covers a cut response (EN8).
      this.context.signal.throwIfAborted();
      response = await this.fetcher.fetch(request, this.listExpect);
      list = this.adapter.parseList(response);
      if (!list.listFound && !list.empty) {
        throw new ScrapeError(
          'layout',
          `No list and no empty marker: ${pathOf(response.url)}`,
          { response },
        );
      }
    }
    if (list.empty) {
      return {
        status: response.status,
        empty: true,
        drafts: [],
        states: [],
        nextCursor: null,
      };
    }
    const checked = this.checkCards(list.cards, response, target);
    const drafts = await this.addDetails(checked);
    const states =
      drafts.length > 0
        ? await this.deps.sink.save(
            this.adapter.site,
            target.siteQueryId,
            drafts,
          )
        : [];
    return {
      status: response.status,
      empty: false,
      drafts,
      states,
      nextCursor: list.nextCursor,
    };
  }

  /** The valid drafts of the cards. More than 20% bad cards is a layout change (EN2, EN8). */
  private checkCards(
    cards: readonly unknown[],
    response: SafeResponse,
    target: PageTarget,
  ): PostingDraft[] {
    const drafts: PostingDraft[] = [];
    for (const card of cards) {
      const draft = this.toDraft(card);
      if (draft) drafts.push(draft);
    }
    const bad = cards.length - drafts.length;
    if (bad === 0) return drafts;
    this.logger.warn({
      event: 'bad-cards',
      site: this.adapter.site,
      queryId: target.siteQueryId,
      bad,
      cards: cards.length,
    });
    if (bad / cards.length > BAD_CARD_SHARE) {
      throw new ScrapeError(
        'layout',
        `${bad} of ${cards.length} cards are bad: ${pathOf(response.url)}`,
        { response },
      );
    }
    return drafts;
  }

  /** The checked draft of a raw card, or `null` for a bad card or a bad draft. */
  private toDraft(raw: unknown): PostingDraft | null {
    const card = this.adapter.cardSchema.safeParse(raw);
    if (!card.success) return null;
    let input: PostingDraftInput;
    try {
      input = this.adapter.toPosting(card.data);
    } catch {
      return null;
    }
    const draft = this.draftSchema.safeParse(input);
    if (!draft.success || draft.data.site !== this.adapter.site) return null;
    return draft.data;
  }

  /** The vacancy pages of the cards that the sink names, one after another (EN9). */
  private async addDetails(drafts: PostingDraft[]): Promise<PostingDraft[]> {
    const detail = this.adapter.detail;
    if (!detail || drafts.length === 0) return drafts;
    const need = await this.deps.sink.needDetail(
      this.adapter.site,
      drafts.map((draft) => draft.externalId),
    );
    const result: PostingDraft[] = [];
    for (const draft of drafts) {
      result.push(
        need.has(draft.externalId)
          ? await this.withDetail(draft, detail)
          : draft,
      );
    }
    return result;
  }

  /**
   * The draft with the fields of its vacancy page. A missing page or an error that is not a
   * block keeps the fields of the list (EN9).
   */
  private async withDetail(
    draft: PostingDraft,
    detail: DetailAdapter,
  ): Promise<PostingDraft> {
    const { signal } = this.context;
    signal.throwIfAborted();
    const warn = (reason: string) =>
      this.logger.warn({
        event: 'detail',
        site: this.adapter.site,
        queryId: this.queryId,
        externalId: draft.externalId,
        reason,
      });
    try {
      const response = await this.fetcher.fetch(detail.request(draft.url), {
        kind: 'detail',
        contentTypes: detail.contentTypes,
        ...this.blockCheck(),
      });
      if (!response) {
        warn('not-found');
        return draft;
      }
      const filled = this.draftSchema.safeParse(
        fillEmpty(draft, detail.parse(response)),
      );
      if (!filled.success) {
        warn('bad-fields');
        return draft;
      }
      return filled.data;
    } catch (error) {
      if (signal.aborted && error === signal.reason) throw error;
      if (error instanceof ScrapeError && error.kind === 'block') throw error;
      warn(kindOf(error));
      return draft;
    }
  }

  /** A block ends the site query; a layout change saves a snapshot and throws (EN8, EN10). */
  private async afterError(
    error: unknown,
    target: PageTarget,
    totals: RunTotals,
  ): Promise<RunResult> {
    const { signal } = this.context;
    if (signal.aborted && error === signal.reason) throw error;
    if (error instanceof ScrapeError) {
      if (error.kind === 'block' || error.kind === 'layout') {
        await this.saveSnapshot(error);
      }
      this.logger.error({
        event: error.kind === 'block' ? 'block' : 'error',
        site: this.adapter.site,
        queryId: target.siteQueryId,
        errorKind: error.kind,
        message: error.message,
      });
      if (error.kind === 'block') {
        // No more requests in this run (EN10).
        this.blocked = true;
        return this.blockedResult(totals);
      }
    }
    throw error;
  }

  /** Saves the response of the error. A failed write must not hide the error. */
  private async saveSnapshot(error: ScrapeError): Promise<void> {
    if (!error.response) return;
    try {
      await this.deps.snapshots.save(
        this.context.run,
        error.response,
        error.kind,
      );
    } catch (writeError) {
      this.logger.error({
        event: 'snapshot',
        site: this.adapter.site,
        errorKind: error.kind,
        message: `Snapshot not saved: ${writeError instanceof Error ? writeError.name : 'error'}`,
      });
    }
  }

  private blockedResult(totals: RunTotals): RunResult {
    return { outcome: 'blocked', errorKind: 'block', totals };
  }

  /** The block check of the adapter for classifyResponse(), when it has one. */
  private blockCheck(): Pick<ResponseExpectation, 'detectBlock'> {
    const adapter = this.adapter;
    if (!adapter.detectBlock) return {};
    return {
      detectBlock: (response) => adapter.detectBlock?.(response) === true,
    };
  }
}

/**
 * The runner of the site jobs (change 261217-1325, SR8): one session for each run, with one
 * ScrapeFetcher (EN5). A feed adapter gets `prepare()` (EN11).
 */
@Injectable()
export class ScrapeEngine implements SiteQueryRunner {
  private readonly userAgent = botUserAgent(parseEnv().APP_VERSION);

  constructor(
    private readonly adapters: AdapterRegistry,
    @Inject(VACANCY_SINK) private readonly sink: VacancySink,
    private readonly snapshots: SnapshotService,
    private readonly runLog: RunLogService,
    @Inject(SAFE_FETCH) private readonly safeFetch: SafeFetchFn,
    private readonly siteFilters: SiteFilterService,
    private readonly savedPages: SavedPagesService,
  ) {}

  startRun(site: SiteId, context: RunContext): RunSession {
    const adapter = this.adapters.get(site);
    const session = new EngineSession(adapter, context, {
      sink: this.sink,
      snapshots: this.snapshots,
      runLog: this.runLog,
      safeFetch: this.safeFetch,
      siteFilters: this.siteFilters,
      savedPages: this.savedPages,
      userAgent: this.userAgent,
    });
    const run = (siteQuery: SiteQuery) => session.run(siteQuery);
    if (adapter.mode === 'feed')
      return { prepare: () => session.prepare(), run };
    return { run };
  }
}
