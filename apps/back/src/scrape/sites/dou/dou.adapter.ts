// The slim entry parses with htmlparser2 and has no network code: each outbound request goes
// through safeFetch() (SEC-08.1).
import { load } from 'cheerio/slim';
import { htmlToText } from '../../../common/html.js';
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
import { parseDouTitle } from './dou-title.js';
import { cardSchema, VACANCY_LINK } from './dou.schema.js';
import type { DouCard } from './dou.schema.js';

// The adapter of DOU: the public RSS search (openspec change 261217-1343, DO1–DO10,
// design.md §2).

const FEED_URL = 'https://jobs.dou.ua/vacancies/feeds/';

/** The child elements of an RSS `item` that make a card (DO4). */
const CARD_FIELDS = ['title', 'link', 'description', 'pubDate'] as const;

/** The link with no query string and no fragment (DO6). */
function withoutQuery(link: string): string {
  const url = new URL(link);
  url.search = '';
  url.hash = '';
  return url.toString();
}

/** The search adapter of DOU (DO1). */
export class DouAdapter implements SearchAdapter<DouCard> {
  readonly site = 'dou' as const;
  readonly mode = 'search' as const;
  /** The same entry as in ALLOWED_HOSTS: one request every 3 s (DO1). */
  readonly host = {
    host: 'jobs.dou.ua',
    maxConcurrent: 1,
    minIntervalMs: 3000,
  };
  readonly contentTypes = [
    'application/rss+xml',
    'application/xml',
    'text/xml',
  ];
  readonly cardSchema = cardSchema;

  /**
   * The RSS search of the keyword, then the parameters of the filters (openspec change
   * 261223-0913, FR4). The RSS has no pages, so the cursor is not used (DO2).
   */
  listRequest(
    siteQuery: SiteQuery,
    _cursor: Cursor | null,
    params: readonly SiteParam[],
  ): RequestSpec {
    const query = new URLSearchParams({ search: siteQuery.keyword });
    for (const { param, value } of params) query.append(param, value);
    return { url: `${FEED_URL}?${query.toString()}` };
  }

  /** The items of the RSS as cards. A body with no `rss > channel` is not a list (DO4). */
  parseList(response: SafeResponse): ListPage {
    // XML mode: in HTML mode `<link>` is an empty element and loses its text.
    const $ = load(response.body.toString('utf8'), { xml: true });
    const channel = $('rss > channel').first();
    if (channel.length === 0) {
      return { listFound: false, empty: false, cards: [], nextCursor: null };
    }
    const cards = channel
      .children('item')
      .toArray()
      .map((item) => {
        const card: Record<string, string> = {};
        for (const field of CARD_FIELDS) {
          card[field] = $(item).children(field).first().text();
        }
        return card;
      });
    return {
      listFound: true,
      empty: cards.length === 0,
      cards,
      nextCursor: null,
    };
  }

  /** The draft of an item (DO6, DO7, design.md §2). The RSS has no HR e-mail (DO9). */
  toPosting(card: DouCard): PostingDraftInput {
    const title = parseDouTitle(card.title);
    const id = VACANCY_LINK.exec(card.link)?.[1];
    if (!id) throw new Error('The link has no vacancy number');
    return {
      site: this.site,
      externalId: id,
      url: withoutQuery(card.link),
      title: title.position,
      companyName: title.companyName,
      salary: title.salary,
      cities: title.cities,
      categories: [],
      remote: title.remote,
      experienceYears: null,
      englishLevel: null,
      description: htmlToText(card.description),
      hrEmail: null,
      publishedAt: new Date(Date.parse(card.pubDate)),
      updatedAt: null,
      promoted: false,
      raw: card,
    };
  }
}
