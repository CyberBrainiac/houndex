import { readFileSync } from 'node:fs';
import { ALLOWED_HOSTS } from '../../../common/outbound/allowed-hosts.js';
import { HostLimiter } from '../../../common/outbound/host-limiter.js';
import type { SiteQuery } from '../../../site-query/site-query.types.js';
import { postingDraftSchema } from '../../engine/posting-draft.js';
import { res } from '../../test-utils.js';
import { DouAdapter } from './dou.adapter.js';

// Unit tests of the changes 261217-1343, 261223-0913 and 261229-1511. Names come from
// openspec/specs/dou-adapter/spec.md; the title rows come from design.md §3 of change
// 261217-1343 and design.md §2 of change 261229-1511.

const FEED = 'https://jobs.dou.ua/vacancies/feeds/';

const adapter = new DouAdapter();

function fixture(name: string): string {
  return readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
}

/** An RSS response with the fixture as the body. */
function rssRes(name: string) {
  const type = name.endsWith('.xml')
    ? 'application/rss+xml; charset=utf-8'
    : 'text/html';
  return res(200, { 'content-type': type }, fixture(name), `${FEED}?search=x`);
}

/** The `dou` site query with the keyword. */
function query(keyword = 'node.js'): SiteQuery {
  return {
    id: 1,
    site: 'dou',
    keyword,
    filters: [],
    hash: '0'.repeat(64),
    pinned: true,
    createdAt: new Date('2026-12-17T10:00:00Z'),
    lastScrapedAt: null,
  } as SiteQuery;
}

/** `item1` of search-node-js.xml, with the changes of the scenario. */
function item1(changes: Record<string, string> = {}): Record<string, string> {
  const card = adapter.parseList(rssRes('search-node-js.xml')).cards[0];
  return { ...(card as Record<string, string>), ...changes };
}

/** The draft of a raw card: the card schema of the adapter, then `toPosting()`. */
function draftOf(card: Record<string, string>) {
  return adapter.toPosting(adapter.cardSchema.parse(card));
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Search request of DOU', () => {
  it('Keyword goes to the search parameter', () => {
    expect(adapter.listRequest(query(), null, []).url).toBe(
      `${FEED}?search=node.js`,
    );
  });

  it('Keyword with special characters is encoded', () => {
    expect(adapter.listRequest(query('c# & .net'), null, []).url).toBe(
      `${FEED}?search=c%23+%26+.net`,
    );
  });

  it('DOU filters go to the URL', () => {
    const params = [
      { param: 'exp', value: '1-3' },
      { param: 'remote', value: '' },
    ];

    expect(adapter.listRequest(query(), null, params).url).toBe(
      `${FEED}?search=node.js&exp=1-3&remote=`,
    );
  });

  it('Value cannot add a parameter', () => {
    const params = [{ param: 'city', value: 'Київ&search=x' }];

    const { url } = adapter.listRequest(query(), null, params);

    expect(new URL(url).searchParams.getAll('search')).toEqual(['node.js']);
  });
});

describe('RSS page of DOU', () => {
  it('RSS with items', () => {
    const page = adapter.parseList(rssRes('search-node-js.xml'));

    expect(page.cards).toHaveLength(3);
    expect(page).toMatchObject({
      listFound: true,
      empty: false,
      nextCursor: null,
    });
  });

  it('RSS with no items', () => {
    const page = adapter.parseList(rssRes('empty.xml'));

    expect(page.cards).toHaveLength(0);
    expect(page.empty).toBe(true);
  });

  it('HTML page is not a list', () => {
    const page = adapter.parseList(rssRes('challenge.html'));

    expect(page.listFound).toBe(false);
    expect(page.cards).toHaveLength(0);
  });
});

describe('Card of DOU', () => {
  it('Full title is split', () => {
    const draft = draftOf(item1());

    expect(draft).toMatchObject({
      site: 'dou',
      externalId: '377053',
      url: 'https://jobs.dou.ua/companies/acme/vacancies/377053/',
      title: 'Senior Backend Engineer',
      companyName: 'Acme',
      salary: { min: 3000, max: 4500, currency: 'USD', period: 'month' },
      cities: ['Київ', 'Львів'],
      categories: [],
      remote: null,
      experienceYears: null,
      englishLevel: null,
      description: 'Text',
      hrEmail: null,
      publishedAt: new Date('2026-12-07T14:21:58Z'),
      updatedAt: null,
      promoted: false,
    });
    expect(postingDraftSchema('jobs.dou.ua').safeParse(draft).success).toBe(
      true,
    );
    // Only the declared fields go to raw (SEC-08.5).
    expect(Object.keys(draft.raw).sort()).toEqual([
      'description',
      'link',
      'pubDate',
      'title',
    ]);
  });

  it('Remote vacancy with a minimum salary', () => {
    const draft = draftOf(
      item1({
        title: 'Менеджер в команду продажу в Acme, від $1200, віддалено',
      }),
    );

    expect(draft).toMatchObject({
      title: 'Менеджер в команду продажу',
      companyName: 'Acme',
      remote: true,
      cities: [],
      salary: { min: 1200, max: null, currency: 'USD', period: 'month' },
    });
  });

  it('Hot link has the same ID', () => {
    const draft = draftOf(
      item1({
        link: 'https://jobs.dou.ua/companies/acme/vacancies/377053/?from=list_hot',
      }),
    );

    expect(draft.externalId).toBe('377053');
    expect(draft.url).toBe(
      'https://jobs.dou.ua/companies/acme/vacancies/377053/',
    );
  });

  it('Title with HTML entities', () => {
    const draft = draftOf(
      item1({
        title: 'AI &amp; Data Engineer в Acme, до&nbsp;$5500, віддалено',
      }),
    );

    expect(draft).toMatchObject({
      title: 'AI & Data Engineer',
      companyName: 'Acme',
      salary: { min: null, max: 5500, currency: 'USD', period: 'month' },
      cities: [],
      remote: true,
    });
  });

  it('Company name with в', () => {
    const draft = draftOf(
      item1({
        title:
          'Розробник в Державний центр управління в надзвичайних ситуаціях, $630–650, Київ',
      }),
    );

    expect(draft).toMatchObject({
      title: 'Розробник',
      companyName: 'Державний центр управління в надзвичайних ситуаціях',
      salary: { min: 630, max: 650, currency: 'USD', period: 'month' },
      cities: ['Київ'],
    });
  });

  it('Each item of the fixture is a valid draft', () => {
    const cards = adapter.parseList(rssRes('search-node-js.xml')).cards;
    const drafts = cards.map((card) => draftOf(card as Record<string, string>));

    for (const draft of drafts) {
      expect(postingDraftSchema('jobs.dou.ua').safeParse(draft).success).toBe(
        true,
      );
    }
    expect(drafts[1]).toMatchObject({
      externalId: '377012',
      salary: { min: 1200, max: null, currency: 'USD', period: 'month' },
      remote: true,
      description:
        'Beta Group шукає менеджера.\n\nВимоги:\n- досвід продажів від 1 року;\n- англійська B1 & вище.',
    });
    expect(drafts[2]).toMatchObject({
      title: 'Node.js Developer (R&D)',
      companyName: 'Gamma Soft',
      salary: null,
      cities: ['Дніпро', 'за кордоном'],
      remote: null,
      publishedAt: new Date('2026-12-04T16:40:00Z'),
    });
  });

  it.each([
    [
      'Software Engineer (Node.js + React) в Seedium.io, віддалено',
      'Software Engineer (Node.js + React)',
      'Seedium.io',
      null,
      [],
      true,
    ],
    [
      'Senior Backend Engineer в Acme, $3000–4500, Київ, Львів',
      'Senior Backend Engineer',
      'Acme',
      { min: 3000, max: 4500, currency: 'USD', period: 'month' },
      ['Київ', 'Львів'],
      null,
    ],
    [
      'Менеджер в команду продажу в Acme, від $1200, віддалено',
      'Менеджер в команду продажу',
      'Acme',
      { min: 1200, max: null, currency: 'USD', period: 'month' },
      [],
      true,
    ],
    ['Node.js Developer', 'Node.js Developer', null, null, [], null],
    [
      'Lead Backend Engineer (Node.js) в iForAI, Черкаси',
      'Lead Backend Engineer (Node.js)',
      'iForAI',
      null,
      ['Черкаси'],
      null,
    ],
    [
      'QA в Svitla Systems, Inc., Київ, Львів, віддалено',
      'QA',
      'Svitla Systems, Inc.',
      null,
      ['Київ', 'Львів'],
      true,
    ],
    [
      'QA в Codebridge Technology, Inc., за кордоном, віддалено',
      'QA',
      'Codebridge Technology, Inc.',
      null,
      ['за кордоном'],
      true,
    ],
    [
      'QA в Азов, 1 корпус НГУ, $600–2800',
      'QA',
      'Азов, 1 корпус НГУ',
      { min: 600, max: 2800, currency: 'USD', period: 'month' },
      [],
      null,
    ],
    [
      'QA в Ekreative, Ukraine, Черкаси, віддалено',
      'QA',
      'Ekreative',
      null,
      ['Черкаси'],
      true,
    ],
    [
      'QA в IT SmartFlex, Україна, віддалено, Київ',
      'QA',
      'IT SmartFlex',
      null,
      ['Київ'],
      true,
    ],
  ])('Title row %s', (title, position, companyName, salary, cities, remote) => {
    const draft = draftOf(item1({ title }));

    expect(draft).toMatchObject({
      title: position,
      companyName,
      salary,
      cities,
      remote,
    });
  });

  it('Link of another form is a bad card', () => {
    const card = item1({ link: 'https://jobs.dou.ua/vacancies/377053/' });

    expect(adapter.cardSchema.safeParse(card).success).toBe(false);
  });
});

describe('Places of a DOU title', () => {
  it('Legal form is a part of the company', () => {
    const draft = draftOf(
      item1({
        title:
          'Senior Front-End Engineer в Svitla Systems, Inc., Київ, Львів, віддалено',
      }),
    );

    expect(draft).toMatchObject({
      companyName: 'Svitla Systems, Inc.',
      cities: ['Київ', 'Львів'],
      remote: true,
    });
  });

  it('Part with a number is a part of the company', () => {
    const draft = draftOf(
      item1({ title: 'Backend Developer в Азов, 1 корпус НГУ, $600–2800' }),
    );

    expect(draft).toMatchObject({
      companyName: 'Азов, 1 корпус НГУ',
      cities: [],
      salary: { min: 600, max: 2800, currency: 'USD', period: 'month' },
    });
  });

  it('Country is not a city', () => {
    const first = draftOf(
      item1({ title: 'Product Engineer в Ekreative, Ukraine, Черкаси' }),
    );
    const second = draftOf(
      item1({
        title: 'Керівник відділу в IT SmartFlex, Україна, віддалено, Київ',
      }),
    );

    expect(first).toMatchObject({
      companyName: 'Ekreative',
      cities: ['Черкаси'],
    });
    expect(second).toMatchObject({
      companyName: 'IT SmartFlex',
      cities: ['Київ'],
    });
  });

  it('City of another country stays a city', () => {
    const draft = draftOf(
      item1({
        title: 'Sales Manager в Acme, Варшава (Польща), за кордоном',
      }),
    );

    expect(draft).toMatchObject({
      companyName: 'Acme',
      cities: ['Варшава (Польща)', 'за кордоном'],
    });
  });
});

describe('DOU pace', () => {
  it('Two DOU requests keep the interval', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const host = ALLOWED_HOSTS.find((h) => h.host === 'jobs.dou.ua');
    expect(host).toEqual({
      host: 'jobs.dou.ua',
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
