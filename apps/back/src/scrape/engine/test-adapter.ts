import { readFileSync } from 'node:fs';
import { z } from 'zod';
import type { SafeResponse } from '../../common/outbound/index.js';
import type { SiteQuery } from '../../site-query/site-query.types.js';
import { res } from '../test-utils.js';
import type { PostingDraftInput } from './posting-draft.js';
import type {
  DetailAdapter,
  FeedAdapter,
  ListPage,
  SearchAdapter,
} from './site-adapter.js';

// The adapter of the engine tests: a site of `dou` with the host `jobs.example`
// (openspec change 261217-1331). The build skips this file.
// A list page is JSON: { items: [...], next: <cursor or null>, empty: <boolean> }.

export const TEST_HOST = {
  host: 'jobs.example',
  maxConcurrent: 1,
  minIntervalMs: 1000,
};

const cardSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  date: z.string(),
  promoted: z.boolean().optional(),
  url: z.string().optional(),
});

export type TestCard = z.infer<typeof cardSchema>;

/** The text of a fixture file. */
export function fixture(name: string): string {
  return readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
}

/** A JSON response of the test site. */
export function jsonRes(
  body: unknown,
  url = 'https://jobs.example/list',
  status = 200,
): SafeResponse {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return res(status, { 'content-type': 'application/json' }, text, url);
}

/** A list page with the cards, as the fixtures have it. */
export function listPage(
  items: readonly Partial<TestCard>[],
  next: string | null = null,
): string {
  return JSON.stringify({ items, next, empty: false });
}

/** `count` fresh cards with the IDs `<prefix>1`, `<prefix>2`, ... */
export function freshCards(count: number, prefix = 'n'): TestCard[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}${i + 1}`,
    title: `Node.js Developer ${i + 1}`,
    date: '2026-12-15T09:00:00Z',
  }));
}

function parseList(response: SafeResponse): ListPage {
  let body: unknown;
  try {
    body = JSON.parse(response.body.toString('utf8'));
  } catch {
    return { listFound: false, empty: false, cards: [], nextCursor: null };
  }
  const page = body as { items?: unknown; next?: unknown; empty?: unknown };
  if (!Array.isArray(page.items)) {
    return { listFound: false, empty: false, cards: [], nextCursor: null };
  }
  return {
    listFound: true,
    empty: page.empty === true,
    cards: page.items,
    nextCursor: typeof page.next === 'string' ? page.next : null,
  };
}

function toPosting(card: TestCard): PostingDraftInput {
  return {
    site: 'dou',
    externalId: card.id,
    url: card.url ?? `https://jobs.example/vacancies/${card.id}`,
    title: card.title,
    companyName: 'Acme',
    salary: null,
    cities: [],
    categories: [],
    remote: null,
    experienceYears: null,
    englishLevel: null,
    description: '',
    hrEmail: null,
    publishedAt: new Date(card.date),
    updatedAt: null,
    promoted: card.promoted ?? false,
    raw: card,
  };
}

/** The vacancy page: JSON `{ description }`. */
const detail: DetailAdapter = {
  contentTypes: ['application/json'],
  request: (url) => ({ url }),
  parse: (response) => {
    const body = JSON.parse(response.body.toString('utf8')) as {
      description?: string;
    };
    return { description: body.description ?? '' };
  },
};

/** The URL of a result page of the test site. The first page is `p1`. */
export function listUrl(keyword: string, cursor: string | null): string {
  return `https://jobs.example/list?q=${encodeURIComponent(keyword)}&page=${cursor ?? 'p1'}`;
}

/** `TestAdapter` in search mode, with an optional vacancy page. */
export function testAdapter(
  options: { detail?: boolean } = {},
): SearchAdapter<TestCard> {
  return {
    site: 'dou',
    mode: 'search',
    host: TEST_HOST,
    contentTypes: ['application/json'],
    listRequest: (siteQuery: SiteQuery, cursor) => ({
      url: listUrl(siteQuery.keyword, cursor),
    }),
    parseList,
    cardSchema,
    toPosting,
    ...(options.detail && { detail }),
  };
}

/** The URL of a feed page of the test site. */
export function feedUrl(cursor: string | null, since: Date | null): string {
  const sinceParam = since ? `&since=${since.toISOString()}` : '';
  return `https://jobs.example/feed?page=${cursor ?? 'p1'}${sinceParam}`;
}

/** The `feed` variant of `TestAdapter`. */
export function testFeedAdapter(): FeedAdapter<TestCard> {
  return {
    site: 'dou',
    mode: 'feed',
    host: TEST_HOST,
    contentTypes: ['application/json'],
    feedRequest: (cursor, since) => ({ url: feedUrl(cursor, since) }),
    parseList,
    cardSchema,
    toPosting,
  };
}
