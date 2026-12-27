import { APPLICATION_STATUSES } from '@repo/shared';
import type { VacancyStatus } from '@repo/shared';
import type { PageQueryDto } from '../common/dto/page-query.dto.js';
import { Prisma } from '../generated/prisma/client.js';
import { foundByJoinSql } from '../user-vacancy/vacancy-access.js';
import { freshPostingSql } from '../vacancy/freshness.js';
import { monthlySalaryUsdSql } from '../vacancy/salary-usd.js';

// The queries of the lists (openspec change 261223-0917, VA1–VA5, VA8, design.md §3). Each value
// is a parameter (SEC-03.1). A list is a query of vacancy IDs: pageSql() and totalSql() read it.

/** The filters of GET /vacancies. They apply together. */
export interface FeedFilters {
  readonly status?: VacancyStatus;
  /** USD for a month. */
  readonly minSalary?: number;
  /** Normalized, as `site_query.keyword`. */
  readonly keyword?: string;
  readonly searchRequestId?: number;
}

/** With no filter, the feed hides `not_interested`. `new` means that no row exists (VA3). */
function statusSql(status: VacancyStatus | undefined): Prisma.Sql {
  if (status === undefined) {
    return Prisma.sql`uv.status IS DISTINCT FROM 'not_interested'`;
  }
  if (status === 'new') return Prisma.sql`uv.status IS NULL`;
  return Prisma.sql`uv.status = ${status}::"UserVacancyStatus"`;
}

/**
 * The minimum salary of the search request hides a vacancy only when the highest known salary of
 * its active postings is lower (openspec change 261224-1240, MS1–MS3). With no known salary,
 * max() is null, the comparison is not true, and the vacancy stays.
 */
function minSalarySql(): Prisma.Sql {
  return Prisma.sql`(r.min_salary_usd IS NULL OR (
      (
        SELECT max(${monthlySalaryUsdSql()})
        FROM vacancy_posting s
        LEFT JOIN currency_rate ON currency = salary_currency
        WHERE s.vacancy_id = p.vacancy_id AND s.status = 'active'
      ) < r.min_salary_usd
    ) IS NOT TRUE)`;
}

/** The IDs of the vacancies that fit a search request of the customer and the filters (VA1, VA2). */
export function feedSql(
  userId: string,
  filters: FeedFilters,
  now: Date,
): Prisma.Sql {
  const { status, minSalary, keyword, searchRequestId } = filters;
  const conditions = [
    Prisma.sql`r.user_id = ${userId}::uuid`,
    Prisma.sql`r.deleted_at IS NULL`,
    Prisma.sql`p.status = 'active'`,
    freshPostingSql(now),
    Prisma.sql`NOT EXISTS (
      SELECT 1 FROM unnest(r.exclude_words) AS w(word)
      WHERE position(lower(w.word) in lower(p.title)) > 0
    )`,
    minSalarySql(),
    statusSql(status),
  ];
  if (minSalary !== undefined) {
    conditions.push(Prisma.sql`${monthlySalaryUsdSql()} >= ${minSalary}`);
  }
  if (keyword !== undefined) {
    conditions.push(Prisma.sql`q.keyword = ${keyword}`);
  }
  if (searchRequestId !== undefined) {
    conditions.push(Prisma.sql`r.id = ${searchRequestId}`);
  }
  return Prisma.sql`
    SELECT DISTINCT p.vacancy_id
    FROM search_request r
    JOIN search_request_site_query l ON l.search_request_id = r.id AND l.ended_at IS NULL
    JOIN site_query q ON q.id = l.site_query_id
    JOIN posting_match m ON m.site_query_id = q.id
    JOIN vacancy_posting p ON p.id = m.posting_id
    LEFT JOIN currency_rate c ON c.currency = p.salary_currency
    LEFT JOIN user_vacancy uv ON uv.vacancy_id = p.vacancy_id AND uv.user_id = r.user_id
    WHERE ${Prisma.join(conditions, ' AND ')}`;
}

/**
 * The IDs of the new vacancies of the feed with their first find in the period
 * (openspec change 261226-1415, ED4). `after` is not in the period, and `until` is. The first find
 * counts all links of the customer, so the same vacancy on a second site is not new again. An
 * older match counts from the time of the link.
 */
export function foundBetweenSql(
  userId: string,
  after: Date,
  until: Date,
  now: Date,
): Prisma.Sql {
  return Prisma.sql`
    SELECT hits.vacancy_id
    FROM (${feedSql(userId, { status: 'new' }, now)}) AS hits
    JOIN (
      SELECT p.vacancy_id, min(greatest(m.created_at, l.created_at)) AS found_at
      FROM vacancy_posting p ${foundByJoinSql(userId)}
      GROUP BY p.vacancy_id
    ) AS found USING (vacancy_id)
    WHERE found.found_at > ${after} AND found.found_at <= ${until}`;
}

/** The IDs of the vacancies with a status of an application, also closed and old ones (VA8). */
export function applicationsSql(userId: string): Prisma.Sql {
  return Prisma.sql`
    SELECT uv.vacancy_id
    FROM user_vacancy uv
    WHERE uv.user_id = ${userId}::uuid
      AND uv.status = ANY(${[...APPLICATION_STATUSES]}::"UserVacancyStatus"[])`;
}

/**
 * The IDs of one page: the newest publication date of the main posting first (VA5). The order of
 * the postings is the order of sortPostings() in vacancy-view.ts (VA6).
 */
export function pageSql(
  list: Prisma.Sql,
  { take, skip }: PageQueryDto,
): Prisma.Sql {
  return Prisma.sql`
    SELECT hits.vacancy_id AS id
    FROM (${list}) AS hits
    CROSS JOIN LATERAL (
      SELECT b.published_at
      FROM vacancy_posting b
      WHERE b.vacancy_id = hits.vacancy_id
      ORDER BY (b.status = 'active') DESC,
        (coalesce(b.salary_max, b.salary_min) IS NOT NULL) DESC,
        b.published_at DESC,
        b.id
      LIMIT 1
    ) AS main
    ORDER BY main.published_at DESC, hits.vacancy_id DESC
    LIMIT ${take} OFFSET ${skip}`;
}

/** The number of the vacancies of all pages. */
export function totalSql(list: Prisma.Sql): Prisma.Sql {
  return Prisma.sql`SELECT count(*)::int AS total FROM (${list}) AS hits`;
}
