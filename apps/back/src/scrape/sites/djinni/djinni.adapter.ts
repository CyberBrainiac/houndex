import { collapseSpaces, parseKyivDateTime } from '@repo/shared';
// The slim entry parses with htmlparser2 and has no network code: each outbound request goes
// through safeFetch() (SEC-08.1).
import { load } from 'cheerio/slim';
import type { SafeResponse } from '../../../common/outbound/index.js';
import type { SiteParam } from '../../../site-filter/site-params.js';
import type { SiteQuery } from '../../../site-query/site-query.types.js';
import type { PostingDraftInput } from '../../engine/posting-draft.js';
import type {
  Cursor,
  ListPage,
  RequestSpec,
  SearchAdapter,
} from '../../engine/site-adapter.js';
import { cardSchema } from './djinni.schema.js';
import type { DjinniCard } from './djinni.schema.js';

// The adapter of Djinni: the search pages of the site (openspec change 261217-1344, DJ1–DJ8,
// design.md §2).

const SEARCH_URL = 'https://djinni.co/jobs/';

/**
 * Djinni chooses the language of the site from this header. The English version, which it gives
 * with no header, hides the vacancies with a Ukrainian text (openspec change 261229-1506, DU1).
 */
const HEADERS = { 'accept-language': 'uk' };

/**
 * The texts of an empty search, with no JSON-LD list on the page (DJ4): the Ukrainian version,
 * and the English one for a page that ignores the header (openspec change 261229-1506, DU2).
 */
const NO_RESULTS = [
  'Немає вакансій за обраними фільтрами',
  'No jobs found',
] as const;

/** The most years of experience of a draft. */
const MAX_YEARS = 30;

type Salary = NonNullable<PostingDraftInput['salary']>;

const CURRENCIES = new Set<string>(['UAH', 'USD', 'EUR']);

/** The units of `baseSalary`. */
const PERIODS = new Map<string, Salary['period']>([
  ['MONTH', 'month'],
  ['YEAR', 'year'],
  ['HOUR', 'hour'],
]);

/** The JSON of a script, or `undefined` when it is not JSON. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** True for a JSON-LD item of the type `JobPosting`. */
function isJobPosting(item: unknown): boolean {
  return (
    typeof item === 'object' &&
    item !== null &&
    (item as Record<string, unknown>)['@type'] === 'JobPosting'
  );
}

/** The `page` number of a URL: 1 when it has none, `null` for a wrong value. */
function pageOf(url: URL): number | null {
  const page = url.searchParams.get('page');
  if (page === null) return 1;
  return /^\d{1,6}$/.test(page) ? Number(page) : null;
}

/** The salary of the draft, or `null` when `baseSalary` cannot be read (design.md §2). */
function toSalary(
  baseSalary: DjinniCard['baseSalary'],
): PostingDraftInput['salary'] {
  if (!baseSalary) return null;
  const period = PERIODS.get(baseSalary.value.unitText);
  if (!CURRENCIES.has(baseSalary.currency) || !period) return null;
  const toAmount = (value: number | null | undefined) =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.round(value)
      : null;
  const min = toAmount(baseSalary.value.minValue);
  const max = toAmount(baseSalary.value.maxValue);
  if (min === null && max === null) return null;
  // A reversed range is not a salary: the draft check would refuse the whole card.
  if (min !== null && max !== null && min > max) return null;
  return {
    min,
    max,
    currency: baseSalary.currency as Salary['currency'],
    period,
  };
}

/** The cities of all places, with no empty text and no repeat. */
function toCities(jobLocation: DjinniCard['jobLocation']): string[] {
  if (!jobLocation) return [];
  const places = Array.isArray(jobLocation) ? jobLocation : [jobLocation];
  const cities = places.flatMap((place) => {
    const locality = place.address?.addressLocality;
    if (!locality) return [];
    return Array.isArray(locality) ? locality : [locality];
  });
  return [
    ...new Set(cities.map((city) => city.trim()).filter((c) => c !== '')),
  ];
}

/** Whole years of experience, at most 30, or `null`. */
function toYears(
  experience: DjinniCard['experienceRequirements'],
): number | null {
  const months = experience?.monthsOfExperience;
  if (typeof months !== 'number' || !Number.isFinite(months)) return null;
  return Math.min(Math.floor(months / 12), MAX_YEARS);
}

/** The search adapter of Djinni (DJ1). */
export class DjinniAdapter implements SearchAdapter<DjinniCard> {
  readonly site = 'djinni' as const;
  readonly mode = 'search' as const;
  /** The same entry as in ALLOWED_HOSTS: one request every 3 s (DJ1). */
  readonly host = {
    host: 'djinni.co',
    maxConcurrent: 1,
    minIntervalMs: 3000,
  };
  readonly contentTypes = ['text/html'];
  readonly cardSchema = cardSchema;

  /**
   * The result page of the keyword, with the fields of the search box of the site, then the
   * parameters of the filters (openspec change 261223-0913, FR4). The next pages add `page`
   * (DJ2).
   */
  listRequest(
    siteQuery: SiteQuery,
    cursor: Cursor | null,
    params: readonly SiteParam[],
  ): RequestSpec {
    const query = new URLSearchParams({
      all_keywords: siteQuery.keyword,
      search_type: 'basic-search',
    });
    for (const { param, value } of params) query.append(param, value);
    if (cursor !== null) query.set('page', cursor);
    return { url: `${SEARCH_URL}?${query.toString()}`, headers: HEADERS };
  }

  /**
   * The `JobPosting` items of the JSON-LD list as cards, and the next page from the links of
   * the pagination (DJ4).
   */
  parseList(response: SafeResponse): ListPage {
    const $ = load(response.body.toString('utf8'));
    let items: unknown[] | undefined;
    $('script[type="application/ld+json"]').each((_, script) => {
      const json = parseJson($(script).text());
      if (Array.isArray(json)) {
        items = json;
        return false;
      }
      return undefined;
    });
    if (!items) {
      const text = $('body').text();
      const empty = NO_RESULTS.some((marker) => text.includes(marker));
      return { listFound: false, empty, cards: [], nextCursor: null };
    }
    return {
      listFound: true,
      empty: false,
      cards: items.filter(isJobPosting),
      nextCursor: this.nextPage($, response.url),
    };
  }

  /** The draft of a card (DJ5–DJ8, design.md §2). The JSON has no HR e-mail (DJ8). */
  toPosting(card: DjinniCard): PostingDraftInput {
    const publishedAt = parseKyivDateTime(card.datePosted);
    if (!publishedAt) throw new Error('datePosted is not a local time');
    return {
      site: this.site,
      externalId: String(card.identifier),
      url: card.url,
      title: collapseSpaces(card.title).trim(),
      companyName: card.hiringOrganization?.name.trim() || null,
      salary: toSalary(card.baseSalary),
      cities: toCities(card.jobLocation),
      categories: card.category?.trim() ? [card.category.toLowerCase()] : [],
      remote: card.jobLocationType === 'TELECOMMUTE' ? true : null,
      experienceYears: toYears(card.experienceRequirements),
      englishLevel: null,
      description: card.description.trim(),
      hrEmail: null,
      publishedAt,
      updatedAt: null,
      promoted: false,
      raw: card,
    };
  }

  /**
   * The page after the current one when a link of the pagination goes to it. The current page
   * is the `page` of the response URL (DJ4).
   */
  private nextPage(
    $: ReturnType<typeof load>,
    responseUrl: string,
  ): Cursor | null {
    let base: URL;
    try {
      base = new URL(responseUrl);
    } catch {
      return null;
    }
    const current = pageOf(base);
    if (current === null) return null;
    const next = current + 1;
    const hrefs = $('.pagination a[href]')
      .toArray()
      .map((link) => $(link).attr('href') ?? '');
    for (const href of hrefs) {
      try {
        if (pageOf(new URL(href, base)) === next) return String(next);
      } catch {
        // A wrong link is not the next page.
      }
    }
    return null;
  }
}
