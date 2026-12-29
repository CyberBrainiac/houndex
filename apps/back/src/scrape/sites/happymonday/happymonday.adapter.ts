import { htmlToText } from '../../../common/html.js';
import type { SafeResponse } from '../../../common/outbound/index.js';
import type { PostingDraftInput } from '../../engine/posting-draft.js';
import type {
  Cursor,
  FeedAdapter,
  ListPage,
  RequestSpec,
} from '../../engine/site-adapter.js';
import { freshSince } from '../../../vacancy/freshness.js';
import { cardSchema, feedPageSchema } from './happymonday.schema.js';
import type { HappyMondayCard } from './happymonday.schema.js';

// The adapter of Happy Monday: the official feed for aggregators
// (openspec change 261217-1338, HM1–HM7, design.md §2).

const FEED_URL = 'https://happymonday.ua/jobs-feed.json';
/** The group "IT-розробка": the feed gives all its categories. Each job has it. */
const GROUP = 'it';
/** The most jobs on one feed page. */
const PER_PAGE = 100;

const NO_LIST: ListPage = {
  listFound: false,
  empty: false,
  cards: [],
  nextCursor: null,
};

type Salary = NonNullable<PostingDraftInput['salary']>;

/** The feed currencies in lower case. */
const CURRENCIES = new Map<string, Salary['currency']>([
  ['uah', 'UAH'],
  ['usd', 'USD'],
  ['eur', 'EUR'],
]);

/** The feed salary types. */
const PERIODS = new Map<string, Salary['period']>([
  ['monthly', 'month'],
  ['yearly', 'year'],
  ['hourly', 'hour'],
]);

/** The time in UTC with no milliseconds, for example `2026-12-03T10:00:00Z`. */
function feedTime(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** The body as JSON, or `undefined` when it is not JSON. */
function parseJson(body: Buffer): unknown {
  try {
    return JSON.parse(body.toString('utf8'));
  } catch {
    return undefined;
  }
}

/** A whole number of the feed text, or `null` for an empty or a wrong value. */
function toAmount(value: string | null): number | null {
  const text = value?.trim() ?? '';
  if (!/^\d+(?:\.\d+)?$/.test(text)) return null;
  return Math.round(Number(text));
}

/** The salary of the draft, or `null` when the feed salary cannot be read (design.md §2). */
function toSalary(
  salary: HappyMondayCard['salary'],
): PostingDraftInput['salary'] {
  if (!salary) return null;
  const currency = CURRENCIES.get(salary.currency.toLowerCase());
  const period = PERIODS.get(salary.type.toLowerCase());
  if (!currency || !period) return null;
  const min = toAmount(salary.min);
  const max = toAmount(salary.max);
  if (min === null && max === null) return null;
  // A reversed range is not a salary: the draft check would refuse the whole card.
  if (min !== null && max !== null && min > max) return null;
  return { min, max, currency, period };
}

/** `true` with `remote`, `false` with other formats only, `null` with no format. */
function toRemote(formats: readonly string[]): boolean | null {
  if (formats.length === 0) return null;
  return formats.includes('remote');
}

/** The texts with no edge spaces, with no empty text. */
function nonEmpty(texts: readonly string[]): string[] {
  return texts.map((text) => text.trim()).filter((text) => text !== '');
}

/** The names of the terms as plain text, with no empty name. */
function names(terms: readonly { name: string }[]): string[] {
  return nonEmpty(terms.map((term) => htmlToText(term.name)));
}

/** The feed adapter of Happy Monday (HM1). */
export class HappyMondayAdapter implements FeedAdapter<HappyMondayCard> {
  readonly site = 'happymonday' as const;
  readonly mode = 'feed' as const;
  /** The same entry as in ALLOWED_HOSTS: 30 requests per minute for each IP (HM1). */
  readonly host = {
    host: 'happymonday.ua',
    maxConcurrent: 1,
    minIntervalMs: 2500,
  };
  readonly contentTypes = ['application/json'];
  readonly cardSchema = cardSchema;

  /**
   * One page of the group `it`, changed since `since`. The first run reads the last FRESH_DAYS
   * days (HM2; openspec change 261217-1358, FM1).
   */
  feedRequest(cursor: Cursor | null, since: Date | null): RequestSpec {
    const from = since ?? freshSince(new Date());
    const page = encodeURIComponent(cursor ?? '1');
    return {
      url: `${FEED_URL}?category=${GROUP}&per_page=${PER_PAGE}&page=${page}&since=${feedTime(from)}`,
    };
  }

  /** The jobs of a feed page. The next page exists while page × per_page < total (HM3). */
  parseList(response: SafeResponse): ListPage {
    const result = feedPageSchema.safeParse(parseJson(response.body));
    if (!result.success) return NO_LIST;
    const { data, meta } = result.data;
    return {
      listFound: true,
      empty: meta.total === 0,
      cards: data,
      nextCursor:
        meta.page * meta.per_page < meta.total ? String(meta.page + 1) : null,
    };
  }

  /**
   * The draft of a job (HM5, design.md §2). The feed has no HR e-mail (HM7). It gives each text
   * as escaped HTML, for example `R&amp;D` (openspec change 261229-1511, TC1).
   */
  toPosting(card: HappyMondayCard): PostingDraftInput {
    return {
      site: this.site,
      externalId: String(card.id),
      url: card.url,
      title: htmlToText(card.title),
      companyName: htmlToText(card.company?.name ?? '') || null,
      salary: toSalary(card.salary),
      cities: names(card.cities),
      // Each job has the group `it`: as a category it would match the keyword `it` everywhere.
      categories: names(
        card.categories.filter((category) => category.slug !== GROUP),
      ).map((name) => name.toLowerCase()),
      remote: toRemote(card.job_format),
      // The feed gives a level, not years: `raw` keeps the level.
      experienceYears: null,
      englishLevel: nonEmpty(card.english_level)[0] ?? null,
      description: htmlToText(card.description),
      hrEmail: null,
      publishedAt: new Date(card.published_at),
      // The site renews `updated_at` of almost all jobs each day with no change of the text, so
      // the age counts from the publication (openspec change 261229-1508, HD1).
      updatedAt: null,
      promoted: false,
      raw: card,
    };
  }
}
