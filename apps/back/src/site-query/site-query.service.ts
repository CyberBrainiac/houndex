import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { collapseSpaces } from '@repo/shared';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { SITE_IDS, SiteQueryError } from './site-query.types.js';
import type {
  SiteFilter,
  SiteId,
  SiteQuery,
  SiteQueryDraft,
} from './site-query.types.js';

// The shared site queries (openspec changes 261217-1324, SQ3–SQ6; 261223-0914, SA10).

/** The input limits (SQ4). A search request has the same limits for its keywords. */
const KEYWORD_MAX = 60;
const FILTER_VALUE_MAX = 60;
const FILTERS_MAX = 10;
const FILTER_NAME = /^[a-z][a-z0-9_]{0,29}$/;
const CONTROL_CHARACTER = /\p{Cc}/u;

/** An active site query is pinned, or a search request uses it (SQ6, SA10). */
const ACTIVE = {
  OR: [{ pinned: true }, { links: { some: { endedAt: null } } }],
} satisfies Prisma.SiteQueryWhereInput;

/** Trim, one space for each run of white space, lower case (SQ3). Another value gives ''. */
export function normalizeText(text: unknown): string {
  return typeof text === 'string'
    ? collapseSpaces(text.trim()).toLowerCase()
    : '';
}

/** 1 to `max` characters and no control character. PostgreSQL counts code points, not graphemes. */
function isShortText(text: string, max: number): boolean {
  const length = Array.from(text).length;
  return length >= 1 && length <= max && !CONTROL_CHARACTER.test(text);
}

/** By name, then by value, in code unit order: the same order on each machine. */
function compareFilters(a: SiteFilter, b: SiteFilter): number {
  if (a.name !== b.name) return a.name < b.name ? -1 : 1;
  if (a.value !== b.value) return a.value < b.value ? -1 : 1;
  return 0;
}

@Injectable()
export class SiteQueryService {
  constructor(private readonly prisma: PrismaService) {}

  /** Normalizes the draft, or throws SiteQueryError for a draft out of the limits (SQ3, SQ4). */
  normalize(draft: SiteQueryDraft): SiteQueryDraft {
    if (!SITE_IDS.includes(draft.site)) {
      throw new SiteQueryError('site', `must be one of ${SITE_IDS.join(', ')}`);
    }
    const keyword = normalizeText(draft.keyword);
    if (!isShortText(keyword, KEYWORD_MAX)) {
      throw new SiteQueryError(
        'keyword',
        `must have 1-${KEYWORD_MAX} characters and no control characters`,
      );
    }
    if (!Array.isArray(draft.filters) || draft.filters.length > FILTERS_MAX) {
      throw new SiteQueryError(
        'filters',
        `must be a list of at most ${FILTERS_MAX} filters`,
      );
    }
    const unique = new Map<string, SiteFilter>();
    for (const filter of draft.filters) {
      const name = normalizeText(filter?.name);
      const value = normalizeText(filter?.value);
      if (!FILTER_NAME.test(name) || !isShortText(value, FILTER_VALUE_MAX)) {
        throw new SiteQueryError(
          'filters',
          `must have names of 1-30 characters a-z, 0-9 and _, and values of 1-${FILTER_VALUE_MAX} characters`,
        );
      }
      unique.set(JSON.stringify([name, value]), { name, value });
    }
    const filters = [...unique.values()].sort(compareFilters);
    return { site: draft.site, keyword, filters };
  }

  /** SHA-256 (hex) of the canonical JSON of a normalized site query (SQ2). */
  hashOf(normal: SiteQueryDraft): string {
    const canonical = JSON.stringify({
      site: normal.site,
      keyword: normal.keyword,
      filters: normal.filters.map(({ name, value }) => ({ name, value })),
    });
    return createHash('sha256').update(canonical).digest('hex');
  }

  /**
   * The one row of the normalized draft. `created` is true only for the call that made
   * the row. Parallel calls make one row with no unique-violation error (SQ5).
   */
  async findOrCreate(
    draft: SiteQueryDraft,
  ): Promise<{ siteQuery: SiteQuery; created: boolean }> {
    const normal = this.normalize(draft);
    const hash = this.hashOf(normal);
    // INSERT … ON CONFLICT DO NOTHING: only the unique hash can conflict.
    const { count } = await this.prisma.siteQuery.createMany({
      data: [
        {
          site: normal.site,
          keyword: normal.keyword,
          filters: normal.filters.map(({ name, value }) => ({ name, value })),
          hash,
        },
      ],
      skipDuplicates: true,
    });
    const siteQuery = await this.prisma.siteQuery.findUniqueOrThrow({
      where: { hash },
    });
    return { siteQuery, created: count === 1 };
  }

  /** The row of the draft with `pinned: true`. A pinned row does not change (SQ7). */
  async pin(draft: SiteQueryDraft): Promise<SiteQuery> {
    const { siteQuery } = await this.findOrCreate(draft);
    if (siteQuery.pinned) return siteQuery;
    return this.prisma.siteQuery.update({
      where: { id: siteQuery.id },
      data: { pinned: true },
    });
  }

  /** The site query when it is an active site query of the site, else null (openspec change 261217-1325, SR11). */
  findActive(site: SiteId, id: number): Promise<SiteQuery | null> {
    return this.prisma.siteQuery.findFirst({ where: { id, site, ...ACTIVE } });
  }

  /** The active site queries of the site, ordered by id (SQ6). */
  listActive(site: SiteId): Promise<SiteQuery[]> {
    return this.prisma.siteQuery.findMany({
      where: { site, ...ACTIVE },
      orderBy: { id: 'asc' },
    });
  }
}
