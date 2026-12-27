import { Injectable } from '@nestjs/common';
import type { VacancyDetails, VacancyFoundBy, VacancyPage } from '@repo/shared';
import { PrismaService } from '../common/database/prisma.service.js';
import type { PageQueryDto } from '../common/dto/page-query.dto.js';
import type { Prisma } from '../generated/prisma/client.js';
import {
  checkVacancyAccess,
  foundByJoinSql,
  vacancyNotFound,
} from '../user-vacancy/vacancy-access.js';
import {
  applicationsSql,
  feedSql,
  foundBetweenSql,
  pageSql,
  totalSql,
} from './feed-sql.js';
import type { FeedFilters } from './feed-sql.js';
import {
  DETAILS_COLUMNS,
  POSTING_COLUMNS,
  toVacancy,
  toVacancyDetails,
} from './vacancy-view.js';

/** One link of the customer that found a vacancy. */
interface FoundByRow extends Omit<VacancyFoundBy, 'foundAt'> {
  readonly vacancyId: number;
  readonly foundAt: Date;
}

/** The vacancies of the customers (openspec change 261223-0917, VA5, VA7, VA8). */
@Injectable()
export class VacancyFeedService {
  constructor(private readonly prisma: PrismaService) {}

  /** The vacancies that the search requests of the customer find now. */
  list(
    userId: string,
    query: FeedFilters & PageQueryDto,
  ): Promise<VacancyPage> {
    return this.readPage(userId, feedSql(userId, query, new Date()), query);
  }

  /** The vacancies with a status of an application. */
  applications(userId: string, page: PageQueryDto): Promise<VacancyPage> {
    return this.readPage(userId, applicationsSql(userId), page);
  }

  /**
   * The new vacancies with their first find after `after` and not after `until`, for the digest
   * (openspec change 261226-1415, ED4).
   */
  listFoundBetween(
    userId: string,
    after: Date,
    until: Date,
    take: number,
  ): Promise<VacancyPage> {
    const list = foundBetweenSql(userId, after, until, new Date());
    return this.readPage(userId, list, { take, skip: 0 });
  }

  /** All data of one vacancy. It does not change the status (SEC-01.10). */
  async get(userId: string, id: number): Promise<VacancyDetails> {
    await checkVacancyAccess(this.prisma, userId, id);
    const [row, foundBy] = await Promise.all([
      this.prisma.vacancy.findUnique({
        where: { id },
        select: {
          id: true,
          lastSeenAt: true,
          postings: { select: DETAILS_COLUMNS },
          statuses: { where: { userId }, select: { status: true } },
        },
      }),
      this.readFoundBy(userId, [id]),
    ]);
    if (!row) throw vacancyNotFound(id);
    return toVacancyDetails(row, foundBy.get(id) ?? []);
  }

  /** The page and the total of a query of vacancy IDs, in the order of the query (VA5). */
  private async readPage(
    userId: string,
    list: Prisma.Sql,
    page: PageQueryDto,
  ): Promise<VacancyPage> {
    const [hits, [count]] = await Promise.all([
      this.prisma.$queryRaw<{ id: number }[]>(pageSql(list, page)),
      this.prisma.$queryRaw<{ total: number }[]>(totalSql(list)),
    ]);
    const ids = hits.map(({ id }) => id);
    const [rows, foundBy] = await Promise.all([
      this.prisma.vacancy.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          lastSeenAt: true,
          postings: { select: POSTING_COLUMNS },
          statuses: { where: { userId }, select: { status: true } },
        },
      }),
      this.readFoundBy(userId, ids),
    ]);
    const byId = new Map(
      rows.map((row) => [row.id, toVacancy(row, foundBy.get(row.id) ?? [])]),
    );
    return {
      items: ids.flatMap((id) => byId.get(id) ?? []),
      total: count?.total ?? 0,
    };
  }

  /** The links of the customer that found each vacancy, in the order of the links (VA7). */
  private async readFoundBy(
    userId: string,
    vacancyIds: number[],
  ): Promise<Map<number, VacancyFoundBy[]>> {
    // 2 postings of one site can have the same link: it is one item with the first time.
    const rows = await this.prisma.$queryRaw<FoundByRow[]>`
      SELECT p.vacancy_id AS "vacancyId", l.search_request_id AS "searchRequestId",
        q.site::text AS site, q.keyword, q.filters,
        min(m.created_at) AS "foundAt", l.ended_at IS NULL AS active
      FROM vacancy_posting p ${foundByJoinSql(userId)}
      JOIN site_query q ON q.id = l.site_query_id
      WHERE p.vacancy_id = ANY(${vacancyIds}::int[])
      GROUP BY p.vacancy_id, l.id, q.id
      ORDER BY l.id`;
    const byVacancy = new Map<number, VacancyFoundBy[]>();
    for (const { vacancyId, foundAt, ...link } of rows) {
      const items = byVacancy.get(vacancyId) ?? [];
      items.push({ ...link, foundAt: foundAt.toISOString() });
      byVacancy.set(vacancyId, items);
    }
    return byVacancy;
  }
}
