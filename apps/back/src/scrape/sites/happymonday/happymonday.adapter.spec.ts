import { readFileSync } from 'node:fs';
import { ALLOWED_HOSTS } from '../../../common/outbound/allowed-hosts.js';
import { HostLimiter } from '../../../common/outbound/host-limiter.js';
import { postingDraftSchema } from '../../engine/posting-draft.js';
import { res } from '../../test-utils.js';
import { isFreshPosting } from '../../../vacancy/freshness.js';
import { HappyMondayAdapter } from './happymonday.adapter.js';

// Unit tests of the changes 261217-1338, 261229-1508 and 261229-1511. Names come from
// openspec/specs/happymonday-adapter/spec.md.

const NOW = new Date('2026-12-17T10:00:00Z');
const FEED = 'https://happymonday.ua/jobs-feed.json';

const adapter = new HappyMondayAdapter();

function fixture(name: string): string {
  return readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
}

/** A feed response with the fixture as the body. */
function feedRes(name: string) {
  const type = name.endsWith('.json') ? 'application/json' : 'text/html';
  return res(200, { 'content-type': type }, fixture(name), `${FEED}?page=1`);
}

/** `job1` of page-1.json, with the changes of the scenario. */
function job1(changes: Record<string, unknown> = {}): Record<string, unknown> {
  const page = JSON.parse(fixture('page-1.json')) as { data: object[] };
  return { ...page.data[0], ...changes };
}

/** The draft of a raw card: the card schema of the adapter, then `toPosting()`. */
function draftOf(card: Record<string, unknown>) {
  return adapter.toPosting(adapter.cardSchema.parse(card));
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Feed request of Happy Monday', () => {
  it('First run reads 14 days', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);

    expect(adapter.feedRequest(null, null).url).toBe(
      `${FEED}?category=it&per_page=100&page=1&since=2026-12-03T10:00:00Z`,
    );
  });

  it('Next page keeps the since time', () => {
    expect(
      adapter.feedRequest('2', new Date('2026-12-17T07:50:00.123Z')).url,
    ).toBe(
      `${FEED}?category=it&per_page=100&page=2&since=2026-12-17T07:50:00Z`,
    );
  });
});

describe('Feed page of Happy Monday', () => {
  it('First page has a next page', () => {
    const page = adapter.parseList(feedRes('page-1.json'));

    expect(page.cards).toHaveLength(3);
    expect(page).toMatchObject({
      listFound: true,
      empty: false,
      nextCursor: '2',
    });
  });

  it('Last page has no next page', () => {
    const page = adapter.parseList(feedRes('page-2.json'));

    expect(page.listFound).toBe(true);
    expect(page.nextCursor).toBeNull();
  });

  it('Empty feed', () => {
    const page = adapter.parseList(feedRes('empty.json'));

    expect(page.cards).toHaveLength(0);
    expect(page.empty).toBe(true);
  });

  it('Body that is not JSON is not a list', () => {
    const page = adapter.parseList(feedRes('not-json.html'));

    expect(page.listFound).toBe(false);
    expect(page.cards).toHaveLength(0);
  });
});

describe('Card of Happy Monday', () => {
  it('Full card', () => {
    const draft = draftOf(job1());

    expect(draft).toMatchObject({
      site: 'happymonday',
      externalId: '2146737',
      url: 'https://happymonday.ua/jobs/2146737',
      title: 'Full-stack JavaScript Developer',
      companyName: 'Acme',
      salary: { min: 80000, max: 100000, currency: 'UAH', period: 'month' },
      cities: [],
      categories: ['fullstack розробник'],
      remote: true,
      experienceYears: null,
      englishLevel: null,
      description: 'Hello team\n- Node.js\n- SQL',
      hrEmail: null,
      publishedAt: new Date('2026-12-05T12:40:05Z'),
      updatedAt: null,
      promoted: false,
    });
    expect(postingDraftSchema('happymonday.ua').safeParse(draft).success).toBe(
      true,
    );
    // Only the declared fields go to raw (SEC-08.5).
    expect(draft.raw).not.toHaveProperty('post_status');
    expect(draft.raw).not.toHaveProperty('expires_at');
  });

  it('Card with no salary and no company', () => {
    const card = job1({ job_format: [] });
    delete card.salary;
    delete card.company;

    const draft = draftOf(card);

    expect(draft.salary).toBeNull();
    expect(draft.companyName).toBeNull();
    expect(draft.remote).toBeNull();
  });

  it('Salary of an unknown type is not kept', () => {
    const draft = draftOf(
      job1({
        salary: {
          type: 'per_project',
          currency: 'uah',
          min: '80000',
          max: '100000',
        },
      }),
    );

    expect(draft.salary).toBeNull();
    expect(draft.raw).toMatchObject({ salary: { type: 'per_project' } });
  });
});

describe('Age of a Happy Monday vacancy', () => {
  it('Update time of the feed is not an update', () => {
    const draft = draftOf(job1());

    expect(draft.publishedAt).toEqual(new Date('2026-12-05T12:40:05Z'));
    expect(draft.updatedAt).toBeNull();
    expect(draft.raw).toMatchObject({
      updated_at: '2026-12-16T13:16:35+00:00',
    });
  });

  it('Old vacancy with a new update time is not fresh', () => {
    const { publishedAt, updatedAt } = draftOf(
      job1({ published_at: '2026-11-10T18:37:00+00:00' }),
    );

    expect(isFreshPosting({ publishedAt, siteUpdatedAt: updatedAt }, NOW)).toBe(
      false,
    );
  });
});

describe('Plain text of Happy Monday', () => {
  it('Title with a special character', () => {
    const draft = draftOf(job1({ title: 'Engineering Manager  (R&amp;D)' }));

    expect(draft.title).toBe('Engineering Manager (R&D)');
  });

  it('Company, city and category with a special character', () => {
    const [term] = job1().categories as object[];
    const draft = draftOf(
      job1({
        company: { ...(job1().company as object), name: 'Smith &amp; Co' },
        cities: [{ ...term, name: 'Bosnia &amp; Herzegovina', slug: 'bosnia' }],
        categories: [{ ...term, name: 'Data &amp; AI', slug: 'data-ai' }],
      }),
    );

    expect(draft).toMatchObject({
      companyName: 'Smith & Co',
      cities: ['Bosnia & Herzegovina'],
      categories: ['data & ai'],
    });
  });
});

describe('Happy Monday pace', () => {
  it('Two requests keep the interval', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const host = ALLOWED_HOSTS.find((h) => h.host === 'happymonday.ua');
    expect(host).toEqual({
      host: 'happymonday.ua',
      maxConcurrent: 1,
      minIntervalMs: 2500,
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
    await vi.advanceTimersByTimeAsync(3000);
    await both;

    expect(starts).toHaveLength(2);
    expect(starts[1]! - starts[0]!).toBe(2500);
  });
});
