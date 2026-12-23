import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ErrorCodes, SEARCH_REQUEST_LIMITS } from '@repo/shared';
import type { SearchRequest, SearchSiteFilter } from '@repo/shared';
import { PrismaService } from '../common/database/prisma.service.js';
import { CustomException } from '../common/errors/custom.exception.js';
import { logError } from '../common/errors/error-logger.js';
import { toAppError } from '../common/errors/to-app-error.js';
import type { Prisma } from '../generated/prisma/client.js';
import { ScrapeRequestService } from '../scrape/scrape-request.service.js';
import { SiteFilterService } from '../site-filter/site-filter.service.js';
import type { CatalogFilter } from '../site-filter/site-filter.types.js';
import { findCatalogOption, toSiteParams } from '../site-filter/site-params.js';
import type { SiteParam } from '../site-filter/site-params.js';
import { SiteQueryService } from '../site-query/site-query.service.js';
import { SITE_IDS, SiteQueryError } from '../site-query/site-query.types.js';
import type {
  SiteQuery,
  SiteQueryDraft,
} from '../site-query/site-query.types.js';
import { splitSearchRequest } from './site-query-split.js';
import type { SearchRequestFields } from './site-query-split.js';

// The search requests of the customers (openspec change 261223-0914, SA1–SA11).

/** The longest time between two cycles, 18:00 to 10:00: an older site query was not active (SA11). */
const NOT_ACTIVE_MS = 16 * 3_600_000;

/** The columns of a response. */
const COLUMNS = {
  id: true,
  keywords: true,
  excludeWords: true,
  minSalaryUsd: true,
  siteFilters: true,
} as const;

type Row = Prisma.SearchRequestGetPayload<{ select: typeof COLUMNS }>;

/** Only this service writes the JSON of the filters, so it has the right shape. */
function toSearchRequest(row: Row): SearchRequest {
  const siteFilters = row.siteFilters as unknown as SearchSiteFilter[];
  return { ...row, siteFilters };
}

/** The active filters of each site. */
type Catalogs = ReadonlyMap<string, readonly CatalogFilter[]>;

/** A site query that the search request needs, with the site keys of now (SA5). */
interface Link<Query> {
  readonly siteQuery: Query;
  readonly siteParams: readonly SiteParam[];
}

function notFound(id: number): CustomException {
  return new CustomException(
    ErrorCodes.RESOURCE_NOT_FOUND,
    `Search request ${id} not found`,
  );
}

function wrongFields(problems: string[]): CustomException {
  return new CustomException(
    ErrorCodes.VALIDATION_FAILED,
    problems.join('; '),
    { details: { validation: problems } },
  );
}

/** A problem has the position of the filter, never its text (SEC-03.10). */
function siteFilterProblems(
  filters: readonly SearchSiteFilter[],
  catalogs: Catalogs,
): string[] {
  return filters.flatMap((item, i) => {
    const found = findCatalogOption(catalogs.get(item.site) ?? [], item);
    if (!found || found.filter.retired || found.option.retired) {
      return [`siteFilters.${i} is not a filter of ${item.site}`];
    }
    const hasOther = filters.some(
      ({ site, name, value }) =>
        site === item.site && name === item.name && value !== item.value,
    );
    return hasOther && !found.filter.multiple
      ? [`siteFilters.${i} is a filter with one option at most`]
      : [];
  });
}

/** The filters with no repeated one, and only their 3 fields. */
function uniqueFilters(filters: readonly SearchSiteFilter[]) {
  const unique = new Map(
    filters.map(({ site, name, value }) => [
      JSON.stringify([site, name, value]),
      { site, name, value },
    ]),
  );
  return [...unique.values()];
}

/**
 * Two saves of one customer run one after another, so they cannot pass the limit or leave an
 * active link on a deleted search request (SA8).
 */
async function lockCustomer(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM app_user WHERE id = ${userId}::uuid FOR UPDATE`;
}

@Injectable()
export class SearchRequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly siteFilters: SiteFilterService,
    private readonly siteQueries: SiteQueryService,
    private readonly scrapeRequests: ScrapeRequestService,
  ) {}

  /** All search requests of the customer: 2 at most, so the list has no pages. */
  async list(userId: string): Promise<SearchRequest[]> {
    const rows = await this.prisma.searchRequest.findMany({
      where: { userId, deletedAt: null },
      orderBy: { id: 'asc' },
      select: COLUMNS,
    });
    return rows.map(toSearchRequest);
  }

  async get(userId: string, id: number): Promise<SearchRequest> {
    const row = await this.prisma.searchRequest.findFirst({
      where: { id, userId, deletedAt: null },
      select: COLUMNS,
    });
    if (!row) throw notFound(id);
    return toSearchRequest(row);
  }

  /** The flow of design.md §4. A refused request makes no site query. */
  async create(
    userId: string,
    input: SearchRequestFields,
  ): Promise<SearchRequest> {
    const { fields, drafts } = await this.check(input);
    await this.checkLimit(this.prisma, userId);
    const links = await this.findSiteQueries(drafts);
    const { id } = await this.prisma.$transaction(async (tx) => {
      await lockCustomer(tx, userId);
      await this.checkLimit(tx, userId);
      const row = await tx.searchRequest.create({
        data: { userId, ...fields },
        select: { id: true },
      });
      await this.saveLinks(tx, row.id, links);
      return row;
    });
    await this.requestScrapes(links);
    return { id, ...fields };
  }

  /** Replaces all fields. A link that stays does not change (SA4, SA9). */
  async update(
    userId: string,
    id: number,
    input: SearchRequestFields,
  ): Promise<SearchRequest> {
    const { fields, drafts } = await this.check(input);
    await this.get(userId, id);
    const links = await this.findSiteQueries(drafts);
    const added = await this.prisma.$transaction(async (tx) => {
      await lockCustomer(tx, userId);
      const { count } = await tx.searchRequest.updateMany({
        where: { id, userId, deletedAt: null },
        data: fields,
      });
      if (count === 0) throw notFound(id);
      return this.saveLinks(tx, id, links);
    });
    await this.requestScrapes(added);
    return { id, ...fields };
  }

  /** The row and its links stay for the history (SA3). */
  async remove(userId: string, id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockCustomer(tx, userId);
      const { count } = await tx.searchRequest.updateMany({
        where: { id, userId, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      if (count === 0) throw notFound(id);
      await this.saveLinks(tx, id, []);
    });
  }

  /** The fields to save and the site query drafts, or 400 for a wrong filter or keyword. */
  private async check(input: SearchRequestFields) {
    const catalogs: Catalogs = new Map(
      await Promise.all(
        SITE_IDS.map(
          async (site) =>
            [site, (await this.siteFilters.active(site)).filters] as const,
        ),
      ),
    );
    const problems = siteFilterProblems(input.siteFilters, catalogs);
    if (problems.length > 0) throw wrongFields(problems);
    const fields = {
      keywords: input.keywords,
      excludeWords: input.excludeWords,
      minSalaryUsd: input.minSalaryUsd,
      siteFilters: uniqueFilters(input.siteFilters),
    };
    const drafts = splitSearchRequest(fields).map(
      (draft): Link<SiteQueryDraft> => {
        const siteQuery = this.normalize(draft);
        const catalog = catalogs.get(siteQuery.site) ?? [];
        return {
          siteQuery,
          siteParams: toSiteParams(catalog, siteQuery.filters),
        };
      },
    );
    return { fields, drafts };
  }

  /** The limits of a site query: 10 filters, and 60 characters in lower case. */
  private normalize(draft: SiteQueryDraft): SiteQueryDraft {
    try {
      return this.siteQueries.normalize(draft);
    } catch (error) {
      if (error instanceof SiteQueryError) throw wrongFields([error.message]);
      throw error;
    }
  }

  /** 400 for a customer with 2 search requests. 401 for a session with no customer row (SA8). */
  private async checkLimit(
    db: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        _count: { select: { searchRequests: { where: { deletedAt: null } } } },
      },
    });
    if (!user) throw new UnauthorizedException();
    const max = SEARCH_REQUEST_LIMITS.requests;
    if (user._count.searchRequests >= max) {
      throw new CustomException(
        ErrorCodes.BAD_REQUEST,
        `You have ${max} of ${max} search requests. Delete one to create another.`,
      );
    }
  }

  /** The site query of each draft. It is safe to repeat: a site query with no link is not active. */
  private async findSiteQueries(
    drafts: readonly Link<SiteQueryDraft>[],
  ): Promise<Link<SiteQuery>[]> {
    const links: Link<SiteQuery>[] = [];
    for (const draft of drafts) {
      const { siteQuery } = await this.siteQueries.findOrCreate(
        draft.siteQuery,
      );
      links.push({ siteQuery, siteParams: draft.siteParams });
    }
    return links;
  }

  /**
   * Ends the active links that are not in `links`, and adds the missing ones. It gives the new
   * links. The caller checked the owner of the search request in the same transaction.
   */
  private async saveLinks(
    tx: Prisma.TransactionClient,
    searchRequestId: number,
    links: readonly Link<SiteQuery>[],
  ): Promise<Link<SiteQuery>[]> {
    const active = { searchRequestId, endedAt: null };
    await tx.searchRequestSiteQuery.updateMany({
      where: {
        ...active,
        siteQueryId: { notIn: links.map(({ siteQuery }) => siteQuery.id) },
      },
      data: { endedAt: new Date() },
    });
    const kept = await tx.searchRequestSiteQuery.findMany({
      where: active,
      select: { siteQueryId: true },
    });
    const keptIds = new Set(kept.map(({ siteQueryId }) => siteQueryId));
    const added = links.filter(({ siteQuery }) => !keptIds.has(siteQuery.id));
    await tx.searchRequestSiteQuery.createMany({
      data: added.map(({ siteQuery, siteParams }) => ({
        searchRequestId,
        siteQueryId: siteQuery.id,
        siteParams: siteParams.map(({ param, value }) => ({ param, value })),
      })),
    });
    return added;
  }

  /**
   * Asks the worker to scrape the site queries that were not active. A failed send is only
   * logged: the next cycle scrapes them (SA11).
   */
  private async requestScrapes(
    links: readonly Link<SiteQuery>[],
  ): Promise<void> {
    const oldest = Date.now() - NOT_ACTIVE_MS;
    await Promise.all(
      links
        .map(({ siteQuery }) => siteQuery)
        .filter(({ lastScrapedAt }) => (lastScrapedAt?.getTime() ?? 0) < oldest)
        .map((siteQuery) =>
          this.scrapeRequests
            .requestNewQuery(siteQuery)
            .catch((error: unknown) =>
              logError(
                toAppError(error, { source: 'job', location: 'query job' }),
              ),
            ),
        ),
    );
  }
}
