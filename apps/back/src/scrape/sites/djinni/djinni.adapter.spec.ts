import { readFileSync } from 'node:fs';
import { ALLOWED_HOSTS } from '../../../common/outbound/allowed-hosts.js';
import { HostLimiter } from '../../../common/outbound/host-limiter.js';
import type { SiteQuery } from '../../../site-query/site-query.types.js';
import { postingDraftSchema } from '../../engine/posting-draft.js';
import { res } from '../../test-utils.js';
import { DjinniAdapter } from './djinni.adapter.js';

// Unit tests of the changes 261217-1344, 261223-0913 and 261229-1506. Names come from
// openspec/specs/djinni-adapter/spec.md.

const SEARCH =
  'https://djinni.co/jobs/?all_keywords=node.js&search_type=basic-search';

const adapter = new DjinniAdapter();

function fixture(name: string): string {
  return readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
}

/** A result page with the fixture as the body and the URL of the page. */
function pageRes(name: string, url = SEARCH) {
  return res(
    200,
    { 'content-type': 'text/html; charset=utf-8' },
    fixture(name),
    url,
  );
}

/** The `djinni` site query with the keyword `node.js`. */
function query(): SiteQuery {
  return {
    id: 1,
    site: 'djinni',
    keyword: 'node.js',
    filters: [],
    hash: '0'.repeat(64),
    pinned: true,
    createdAt: new Date('2026-12-17T10:00:00Z'),
    lastScrapedAt: null,
  } as SiteQuery;
}

/** The card with the index of search-page-1.html, with no key of `omit`. */
function job(index: number, omit: string[] = []): Record<string, unknown> {
  const card = {
    ...(adapter.parseList(pageRes('search-page-1.html')).cards[index] as Record<
      string,
      unknown
    >),
  };
  for (const key of omit) delete card[key];
  return card;
}

/** The draft of a raw card: the card schema of the adapter, then `toPosting()`. */
function draftOf(card: Record<string, unknown>) {
  return adapter.toPosting(adapter.cardSchema.parse(card));
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Search request of Djinni', () => {
  it('First page of a keyword', () => {
    expect(adapter.listRequest(query(), null, []).url).toBe(SEARCH);
  });

  it('Next page of a keyword', () => {
    expect(adapter.listRequest(query(), '2', []).url).toBe(`${SEARCH}&page=2`);
  });

  it('Djinni filters go to the URL', () => {
    const params = [
      { param: 'exp_level', value: '2y' },
      { param: 'exp_level', value: '3y' },
    ];

    expect(adapter.listRequest(query(), '2', params).url).toBe(
      `${SEARCH}&exp_level=2y&exp_level=3y&page=2`,
    );
  });

  it('Each page asks for the Ukrainian version', () => {
    for (const cursor of [null, '2']) {
      expect(adapter.listRequest(query(), cursor, []).headers).toEqual({
        'accept-language': 'uk',
      });
    }
  });
});

describe('Result page of Djinni', () => {
  it('Page with a next page', () => {
    const page = adapter.parseList(pageRes('search-page-1.html'));

    expect(page.cards).toHaveLength(3);
    expect(page).toMatchObject({
      listFound: true,
      empty: false,
      nextCursor: '2',
    });
  });

  it('Last page of Djinni', () => {
    const page = adapter.parseList(
      pageRes('search-last.html', `${SEARCH}&page=3`),
    );

    expect(page.listFound).toBe(true);
    expect(page.cards).toHaveLength(1);
    expect(page.nextCursor).toBeNull();
  });

  it('Search with no results', () => {
    const page = adapter.parseList(pageRes('no-results.html'));

    expect(page.cards).toHaveLength(0);
    expect(page.empty).toBe(true);
  });

  it('English page with no results', () => {
    const page = adapter.parseList(pageRes('no-results-en.html'));

    expect(page.cards).toHaveLength(0);
    expect(page.empty).toBe(true);
  });

  it('Page with no JSON is not a list', () => {
    const page = adapter.parseList(pageRes('no-json.html'));

    expect(page.listFound).toBe(false);
    expect(page.empty).toBe(false);
    expect(page.cards).toHaveLength(0);
  });

  it('Middle page links to the page after it', () => {
    // The pagination of page 1 also has links to pages 2 and 3: only page 2 follows page 1.
    const page = adapter.parseList(
      pageRes('search-page-1.html', `${SEARCH}&page=2`),
    );

    expect(page.nextCursor).toBe('3');
  });
});

describe('Card of Djinni', () => {
  it('Full Djinni card', () => {
    const draft = draftOf(job(0));

    expect(draft).toMatchObject({
      site: 'djinni',
      externalId: '862777',
      url: 'https://djinni.co/jobs/862777-senior-back-end-developer/',
      title: 'Senior Back-end Developer',
      companyName: 'Acme',
      salary: { min: 6500, max: 7500, currency: 'USD', period: 'month' },
      cities: [],
      categories: ['node.js'],
      remote: true,
      experienceYears: 5,
      englishLevel: null,
      hrEmail: null,
      publishedAt: new Date('2026-12-16T14:22:17.562Z'),
      updatedAt: null,
      promoted: false,
    });
    expect(draft.description).toMatch(/^Acme builds a payment platform\.\n/);
    expect(postingDraftSchema('djinni.co').safeParse(draft).success).toBe(true);
    // Only the declared fields go to raw (SEC-08.5).
    expect(draft.raw).not.toHaveProperty('validThrough');
    expect(draft.raw).not.toHaveProperty('applicantLocationRequirements');
    expect(draft.raw).not.toHaveProperty('hiringOrganization.sameAs');
  });

  it('Card with no salary', () => {
    const draft = draftOf(job(0, ['baseSalary', 'jobLocationType']));

    expect(draft.salary).toBeNull();
    expect(draft.remote).toBeNull();
  });

  it('Anonymous card with cities', () => {
    const draft = draftOf(job(1));

    expect(draft).toMatchObject({
      companyName: null,
      cities: ['Kyiv', 'Lviv'],
      salary: null,
      remote: null,
      categories: ['javascript'],
      experienceYears: 2,
    });
  });

  it('Card with Ukrainian city names', () => {
    const card = job(1);
    card.jobLocation = {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: ['Київ', 'Одеса'],
      },
    };

    expect(draftOf(card).cities).toEqual(['Київ', 'Одеса']);
  });

  it('Cities of several places', () => {
    const draft = draftOf(job(2));

    expect(draft).toMatchObject({
      companyName: 'Beta Soft',
      cities: ['Dnipro'],
      remote: true,
      experienceYears: 0,
    });
  });

  it('Salary of another unit is not kept', () => {
    const card = job(0);
    const salary = card.baseSalary as { value: Record<string, unknown> };
    card.baseSalary = {
      ...salary,
      value: { ...salary.value, unitText: 'WEEK' },
    };

    expect(draftOf(card).salary).toBeNull();
  });

  it('Link of another form is a bad card', () => {
    const card = { ...job(0), url: 'https://djinni.co/q/862777/' };

    expect(adapter.cardSchema.safeParse(card).success).toBe(false);
  });
});

describe('Djinni pace', () => {
  it('Two Djinni requests keep the interval', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const host = ALLOWED_HOSTS.find((h) => h.host === 'djinni.co');
    expect(host).toEqual({
      host: 'djinni.co',
      maxConcurrent: 1,
      minIntervalMs: 3000,
    });
    expect(adapter.host).toEqual(host);
    const limiter = new HostLimiter();
    const starts: number[] = [];
    const request = async () => {
      starts.push(Date.now());
    };

    const both = Promise.all([
      limiter.run(adapter.host, request),
      limiter.run(adapter.host, request),
    ]);
    await vi.advanceTimersByTimeAsync(3500);
    await both;

    expect(starts).toHaveLength(2);
    expect(starts[1]! - starts[0]!).toBe(3000);
  });
});
