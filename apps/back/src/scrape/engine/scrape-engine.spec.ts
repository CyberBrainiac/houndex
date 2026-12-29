import { Logger } from '@nestjs/common';
import type { SafeResponse } from '../../common/outbound/index.js';
import type { SiteFilterService } from '../../site-filter/site-filter.service.js';
import type { SiteQuery } from '../../site-query/site-query.types.js';
import { ScrapeError } from '../errors/scrape.error.js';
import type { RunLogService } from '../run-log.service.js';
import type { SavedPagesService } from '../saved-pages.service.js';
import type { SafeFetchFn } from '../scrape-fetcher.js';
import type { RunContext, RunSession } from '../site-query-runner.js';
import type { SnapshotService } from '../snapshot.service.js';
import { nodeError, res } from '../test-utils.js';
import { AdapterRegistry } from './adapter-registry.js';
import type { PostingDraft } from './posting-draft.js';
import { ScrapeEngine } from './scrape-engine.js';
import type { SiteAdapter } from './site-adapter.js';
import {
  feedUrl,
  fixture,
  freshCards,
  jsonRes,
  listPage,
  listUrl,
  testAdapter,
  testFeedAdapter,
} from './test-adapter.js';
import type { DraftState, VacancySink } from './vacancy-sink.js';

// Unit tests of the changes 261217-1331, 261223-0913, 261223-1517 and 261229-1507. Names come from
// openspec/specs/scrape-engine/spec.md.
// The engine gets a fake safeFetch() with the fixture pages, a fake sink, a fake
// SnapshotService, SiteFilterService and SavedPagesService. `today` is 2026-12-17.

const P1 = listUrl('node.js', null);
const P2 = listUrl('node.js', 'p2');
const OLD_DATE = '2026-11-20T09:00:00Z';

/** The pinned dou site query 1 with the keyword `node.js`. */
function siteQuery(lastScrapedAt: Date | null = null): SiteQuery {
  return {
    id: 1,
    site: 'dou',
    keyword: 'node.js',
    filters: [],
    hash: 'a'.repeat(64),
    pinned: true,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    lastScrapedAt,
  };
}

/** The response of a page of the test site at the URL. */
function page(url: string, body: string): SafeResponse {
  return jsonRes(body, url);
}

type Routes = Record<string, SafeResponse | SafeResponse[]>;

/**
 * The engine with the fakes. A route with an array gives its responses in order. The run is a
 * cycle run, or a query run with `cycleId: null`.
 */
function setup(
  adapter: SiteAdapter,
  routes: Routes,
  cycleId: number | null = 3,
) {
  const queue = new Map(
    Object.entries(routes).map(([url, value]) => [
      url,
      Array.isArray(value) ? [...value] : [value],
    ]),
  );
  const fetch = vi.fn<SafeFetchFn>(async (url) => {
    const responses = queue.get(url);
    if (!responses?.length) throw new Error(`No fake route for ${url}`);
    return (responses.length > 1 ? responses.shift() : responses[0])!;
  });
  const sink = {
    needDetail: vi.fn<VacancySink['needDetail']>(async () => new Set()),
    save: vi.fn<VacancySink['save']>(async (_site, _query, drafts) =>
      drafts.map((): DraftState => 'new'),
    ),
    matchFeed: vi.fn<VacancySink['matchFeed']>(async () => ({
      found: 0,
      newCount: 0,
    })),
  };
  const snapshots = { save: vi.fn(async () => 1) };
  const runLog = {
    lastDoneStartedAt: vi.fn<RunLogService['lastDoneStartedAt']>(
      async () => null,
    ),
  };
  const siteFilters = {
    paramsOf: vi.fn<SiteFilterService['paramsOf']>(async () => []),
  };
  const savedPages = {
    save: vi.fn<SavedPagesService['save']>(async () => {}),
  };
  const controller = new AbortController();
  const progress = vi.fn(async () => {});
  const context: RunContext = {
    run: { id: 7, cycleId, site: 'dou' },
    signal: controller.signal,
    progress,
  };
  const engine = new ScrapeEngine(
    new AdapterRegistry([adapter]),
    sink,
    snapshots as unknown as SnapshotService,
    runLog as unknown as RunLogService,
    fetch,
    siteFilters as unknown as SiteFilterService,
    savedPages as unknown as SavedPagesService,
  );
  const session: RunSession = engine.startRun('dou', context);
  const urls = () => fetch.mock.calls.map((call) => call[0]);
  /** The drafts of all calls of sink.save(). */
  const saved = () =>
    sink.save.mock.calls.flatMap((call) => call[2]) as PostingDraft[];
  return {
    fetch,
    sink,
    snapshots,
    runLog,
    siteFilters,
    savedPages,
    controller,
    context,
    progress,
    session,
    urls,
    saved,
  };
}

let warnSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Bot identity', () => {
  it('Request has the bot name', async () => {
    vi.stubEnv('APP_VERSION', '1.2.0');
    const { fetch, session } = setup(testAdapter(), {
      [P1]: page(P1, fixture('page-1.json')),
      [P2]: page(P2, fixture('page-2.json')),
    });

    await session.run(siteQuery());

    expect(fetch).toHaveBeenCalledTimes(2);
    for (const [, options] of fetch.mock.calls) {
      expect(options?.headers?.['user-agent']).toBe(
        'HoundexBot/1.2.0 (+https://github.com/CyberBrainiac/houndex/blob/main/docs/houndex-bot.md)',
      );
    }
  });
});

describe('Page loop', () => {
  it('Engine follows the next cursor', async () => {
    const { session, urls, progress } = setup(testAdapter(), {
      [P1]: page(P1, fixture('page-1.json')),
      [P2]: page(P2, fixture('page-2.json')),
    });

    const result = await session.run(siteQuery());

    expect(urls()).toEqual([P1, P2]);
    expect(result).toEqual({
      outcome: 'done',
      totals: { pages: 2, requests: 2, found: 3, newCount: 3 },
    });
    expect(progress).toHaveBeenCalledTimes(2);
  });
});

describe('Stop rules', () => {
  it('Old page stops the site query', async () => {
    const { session, urls } = setup(testAdapter(), {
      [P1]: page(P1, fixture('old-page.json')),
      [P2]: page(P2, fixture('page-2.json')),
    });

    await session.run(siteQuery());

    expect(urls()).toEqual([P1]);
  });

  it('Old promoted card does not stop the site query', async () => {
    const promoted = {
      id: 'p',
      title: 'Promoted',
      date: OLD_DATE,
      promoted: true,
    };
    const { session, urls } = setup(testAdapter(), {
      [P1]: page(P1, listPage([promoted, ...freshCards(1)], 'p2')),
      [P2]: page(P2, fixture('page-2.json')),
    });

    await session.run(siteQuery());

    expect(urls()).toEqual([P1, P2]);
  });

  it('Unchanged page stops a known site query', async () => {
    const { session, sink, urls } = setup(testAdapter(), {
      [P1]: page(P1, fixture('page-1.json')),
      [P2]: page(P2, fixture('page-2.json')),
    });
    sink.save.mockImplementation(async (_site, _query, drafts) =>
      drafts.map((): DraftState => 'unchanged'),
    );

    await session.run(siteQuery(new Date('2026-12-16T08:00:00Z')));

    expect(urls()).toEqual([P1]);
  });

  it('Unchanged page does not stop a new site query', async () => {
    const { session, sink, urls } = setup(testAdapter(), {
      [P1]: page(P1, fixture('page-1.json')),
      [P2]: page(P2, fixture('page-2.json')),
    });
    sink.save.mockImplementation(async (_site, _query, drafts) =>
      drafts.map((): DraftState => 'unchanged'),
    );

    await session.run(siteQuery());

    expect(urls()).toEqual([P1, P2]);
  });

  it('Repeated next page stops the loop', async () => {
    const { session, urls } = setup(testAdapter(), {
      [P1]: page(P1, fixture('page-1.json')),
      [P2]: page(P2, listPage(freshCards(1), 'p1')),
    });

    const result = await session.run(siteQuery());

    expect(urls()).toEqual([P1, P2]);
    expect(result.outcome).toBe('done');
    const warnings = JSON.stringify(warnSpy.mock.calls);
    expect(warnings).toContain('loop');
    expect(warnings).toContain('dou');
  });
});

describe('Parameters of a site query', () => {
  it('Each page gets the parameters', async () => {
    const adapter = testAdapter();
    const listRequest = vi.spyOn(adapter, 'listRequest');
    const { session, siteFilters } = setup(adapter, {
      [P1]: page(P1, listPage(freshCards(2, 'a'), 'p2')),
      [P2]: page(P2, listPage(freshCards(2, 'b'))),
    });
    const params = [{ param: 'exp', value: '1-3' }];
    siteFilters.paramsOf.mockResolvedValue(params);
    const filters = [{ name: 'exp', value: '1-3' }];
    const query = { ...siteQuery(), filters };

    await session.run(query);

    expect(siteFilters.paramsOf).toHaveBeenCalledTimes(1);
    expect(siteFilters.paramsOf).toHaveBeenCalledWith('dou', filters);
    expect(listRequest.mock.calls).toEqual([
      [query, null, params],
      [query, 'p2', params],
    ]);
  });
});

describe('Card check', () => {
  it('One bad card is skipped', async () => {
    const noId = { title: 'No ID', date: '2026-12-15T09:00:00Z' };
    const { session, saved } = setup(testAdapter(), {
      [P1]: page(P1, listPage([...freshCards(9), noId])),
    });

    const result = await session.run(siteQuery());

    expect(saved()).toHaveLength(9);
    expect(result.totals.found).toBe(9);
  });

  it('Draft with a link to another host is skipped', async () => {
    const evil = {
      id: 'x',
      title: 'Node.js Developer',
      date: '2026-12-15T09:00:00Z',
      url: 'https://evil.example/1',
    };
    const { session, saved } = setup(testAdapter(), {
      [P1]: page(P1, listPage([...freshCards(9), evil])),
    });

    await session.run(siteQuery());

    expect(saved()).toHaveLength(9);
    for (const draft of saved()) {
      expect(new URL(draft.url).host).not.toBe('evil.example');
    }
  });

  it('Many bad cards are a layout change', async () => {
    const noId = { title: 'No ID', date: '2026-12-15T09:00:00Z' };
    const response = page(P1, listPage([...freshCards(7), noId, noId, noId]));
    const { session, snapshots, context, sink } = setup(testAdapter(), {
      [P1]: response,
    });

    const error = await session.run(siteQuery()).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ScrapeError);
    expect((error as ScrapeError).kind).toBe('layout');
    expect(snapshots.save).toHaveBeenCalledWith(
      context.run,
      response,
      'layout',
    );
    expect(sink.save).not.toHaveBeenCalled();
  });

  it('Page with no list is requested again', async () => {
    const noList = page(P1, fixture('no-list.json'));
    const { session, urls, snapshots } = setup(testAdapter(), {
      [P1]: [noList, noList],
    });

    const error = await session.run(siteQuery()).catch((e: unknown) => e);

    expect(urls()).toEqual([P1, P1]);
    expect(error).toBeInstanceOf(ScrapeError);
    expect((error as ScrapeError).kind).toBe('layout');
    expect(snapshots.save).toHaveBeenCalledWith(
      expect.anything(),
      noList,
      'layout',
    );
  });

  it('Empty result is not an error', async () => {
    const { session } = setup(testAdapter(), {
      [P1]: page(P1, fixture('empty.json')),
    });

    const result = await session.run(siteQuery());

    expect(result).toEqual({
      outcome: 'done',
      totals: { pages: 1, requests: 1, found: 0, newCount: 0 },
    });
  });
});

describe('Vacancy pages', () => {
  const A_URL = 'https://jobs.example/vacancies/a';
  const cardsAB = listPage([
    { id: 'a', title: 'Node.js Developer', date: '2026-12-15T09:00:00Z' },
    { id: 'b', title: 'React Developer', date: '2026-12-15T09:00:00Z' },
  ]);

  it('New card gets its vacancy page', async () => {
    const { session, sink, urls, saved } = setup(
      testAdapter({ detail: true }),
      {
        [P1]: page(P1, cardsAB),
        [A_URL]: jsonRes(fixture('detail-a.json'), A_URL),
      },
    );
    sink.needDetail.mockResolvedValue(new Set(['a']));

    await session.run(siteQuery());

    expect(sink.needDetail).toHaveBeenCalledWith('dou', ['a', 'b']);
    expect(urls()).toEqual([P1, A_URL]);
    expect(saved().find((d) => d.externalId === 'a')?.description).toBe(
      'Full text',
    );
    expect(saved().find((d) => d.externalId === 'b')?.description).toBe('');
  });

  it('Missing vacancy page keeps the card', async () => {
    const { session, sink, saved } = setup(testAdapter({ detail: true }), {
      [P1]: page(P1, cardsAB),
      [A_URL]: jsonRes('', A_URL, 404),
    });
    sink.needDetail.mockResolvedValue(new Set(['a']));

    const result = await session.run(siteQuery());

    const draftA = saved().find((d) => d.externalId === 'a');
    expect(draftA).toMatchObject({
      title: 'Node.js Developer',
      description: '',
    });
    expect(result.outcome).toBe('done');
  });
});

describe('Block ends the site', () => {
  it('Block of page 2 ends the run', async () => {
    const blocked = res(403, {}, '<html>blocked</html>', P2);
    const { session, snapshots, context, fetch } = setup(testAdapter(), {
      [P1]: page(P1, fixture('page-1.json')),
      [P2]: blocked,
    });

    const result = await session.run(siteQuery());

    expect(result).toMatchObject({
      outcome: 'blocked',
      errorKind: 'block',
      totals: { pages: 1, requests: 2 },
    });
    expect(snapshots.save).toHaveBeenCalledWith(context.run, blocked, 'block');
    fetch.mockClear();
    const next = await session.run({ ...siteQuery(), id: 2, keyword: 'react' });
    expect(fetch).not.toHaveBeenCalled();
    expect(next.outcome).toBe('blocked');
  });
});

describe('Saved pages of a run', () => {
  const run = { id: 7, cycleId: 3, site: 'dou' };

  it('Each list page and vacancy page is saved', async () => {
    const cardUrl = 'https://jobs.example/vacancies/a';
    const list = page(
      P1,
      listPage([
        { id: 'a', title: 'Node.js Developer', date: '2026-12-15T09:00:00Z' },
      ]),
    );
    const detail = jsonRes(fixture('detail-a.json'), cardUrl);
    const { session, sink, savedPages } = setup(testAdapter({ detail: true }), {
      [P1]: list,
      [cardUrl]: detail,
    });
    sink.needDetail.mockResolvedValue(new Set(['a']));

    await session.run(siteQuery());

    expect(savedPages.save.mock.calls).toEqual([
      [run, 1, list],
      [run, 1, detail],
    ]);
  });

  it('Retry and block are saved', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-17T10:00:00Z') });
    const overload = res(503, {}, 'busy', P1);
    const blocked = res(403, {}, '<html>blocked</html>', P1);
    const { session, savedPages } = setup(testAdapter(), {
      [P1]: [overload, blocked],
    });

    const running = session.run(siteQuery());
    await vi.runAllTimersAsync();
    const result = await running;

    expect(savedPages.save.mock.calls).toEqual([
      [run, 1, overload],
      [run, 1, blocked],
    ]);
    expect(result.outcome).toBe('blocked');
  });

  it('Failed write does not stop the run', async () => {
    const url = `${P1}&page=1`;
    const { session, savedPages } = setup(testAdapter(), {
      [P1]: page(url, listPage(freshCards(1), 'p2')),
      [P2]: page(url, listPage(freshCards(1, 'b'))),
    });
    savedPages.save.mockRejectedValue(nodeError('ENOSPC'));

    const result = await session.run(siteQuery());

    expect(result.outcome).toBe('done');
    expect(warnSpy).toHaveBeenCalledTimes(2);
    const warnings = JSON.stringify(warnSpy.mock.calls);
    expect(warnings).toContain('ENOSPC');
    expect(warnings).not.toContain('page=1');
    expect(warnings).not.toContain('"cards"');
  });
});

describe('Stop between pages', () => {
  it('Abort after page 1 stops the loop', async () => {
    const { session, sink, controller, urls } = setup(testAdapter(), {
      [P1]: page(P1, fixture('page-1.json')),
      [P2]: page(P2, fixture('page-2.json')),
    });
    const reason = new Error('Worker stops');
    sink.save.mockImplementation(async (_site, _query, drafts) => {
      controller.abort(reason);
      return drafts.map((): DraftState => 'new');
    });

    const error = await session.run(siteQuery()).catch((e: unknown) => e);

    expect(error).toBe(reason);
    expect(urls()).toEqual([P1]);
  });
});

describe('Feed mode', () => {
  it('Cycle run reads the whole feed', async () => {
    const url = feedUrl(null, null);
    const { session, runLog, urls, sink } = setup(testFeedAdapter(), {
      [url]: jsonRes(fixture('feed-1.json'), url),
    });
    runLog.lastDoneStartedAt.mockResolvedValue(
      new Date('2026-12-17T08:00:00Z'),
    );

    await session.prepare?.();

    expect(urls()).toEqual([url]);
    expect(new URL(url).searchParams.has('since')).toBe(false);
    expect(sink.save).toHaveBeenCalledWith('dou', null, expect.any(Array));
  });

  it('Prepare reads the feed since the last run', async () => {
    const since = new Date('2026-12-17T07:50:00Z');
    const url = feedUrl(null, since);
    const { session, runLog, urls, sink } = setup(
      testFeedAdapter(),
      { [url]: jsonRes(fixture('feed-1.json'), url) },
      null,
    );
    runLog.lastDoneStartedAt.mockResolvedValue(
      new Date('2026-12-17T08:00:00Z'),
    );

    const result = await session.prepare?.();

    expect(runLog.lastDoneStartedAt).toHaveBeenCalledWith('dou');
    expect(new URL(urls()[0] ?? '').searchParams.get('since')).toBe(
      '2026-12-17T07:50:00.000Z',
    );
    expect(sink.save).toHaveBeenCalledWith('dou', null, expect.any(Array));
    expect(result).toEqual({
      outcome: 'done',
      totals: { pages: 1, requests: 1, found: 2, newCount: 2 },
    });
  });

  it('Unchanged feed page does not stop the read', async () => {
    const url1 = feedUrl(null, null);
    const url2 = feedUrl('p2', null);
    const { session, runLog, urls, sink } = setup(testFeedAdapter(), {
      [url1]: jsonRes(fixture('feed-unchanged.json'), url1),
      [url2]: jsonRes(listPage(freshCards(1)), url2),
    });
    runLog.lastDoneStartedAt.mockResolvedValue(
      new Date('2026-12-17T08:00:00Z'),
    );
    sink.save.mockResolvedValueOnce(['unchanged', 'unchanged']);

    const result = await session.prepare?.();

    expect(urls()).toEqual([url1, url2]);
    expect(result?.totals.newCount).toBe(1);
  });

  it('Feed page with only old cards does not stop the read', async () => {
    const url1 = feedUrl(null, null);
    const url2 = feedUrl('p2', null);
    const { session, urls } = setup(testFeedAdapter(), {
      [url1]: jsonRes(fixture('feed-old.json'), url1),
      [url2]: jsonRes(listPage(freshCards(1)), url2),
    });

    await session.prepare?.();

    expect(urls()).toEqual([url1, url2]);
  });

  it('Feed site query matches locally', async () => {
    const url = feedUrl(null, null);
    const { session, sink, fetch } = setup(testFeedAdapter(), {
      [url]: jsonRes(fixture('feed-1.json'), url),
    });
    sink.matchFeed.mockResolvedValue({ found: 4, newCount: 1 });
    await session.prepare?.();
    fetch.mockClear();
    vi.setSystemTime(new Date('2026-12-17T10:05:00Z'));
    const query = siteQuery();

    const result = await session.run(query);

    expect(fetch).not.toHaveBeenCalled();
    expect(sink.matchFeed).toHaveBeenCalledWith(
      'dou',
      query,
      new Date('2026-12-17T10:00:00Z'),
    );
    expect(result).toEqual({
      outcome: 'done',
      totals: { pages: 0, requests: 0, found: 4, newCount: 1 },
    });
  });
});
