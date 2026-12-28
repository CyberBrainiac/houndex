import { Prisma } from '../generated/prisma/client.js';

/**
 * The salary of a posting for one month in USD, as SQL (openspec change 261223-0915, CR5). It is
 * the highest amount: it tells if the vacancy can pay enough. A year has 12 months, and a month
 * has 160 work hours. It is null for a posting with no salary or no rate.
 *
 * The columns have no table alias, so use it in a query (or a subquery) with one
 * `vacancy_posting` and a `LEFT JOIN currency_rate ON currency = salary_currency`.
 */
export function monthlySalaryUsdSql(): Prisma.Sql {
  // numeric: an integer amount for an hour times 160 can pass the limit of integer.
  return Prisma.sql`(
    CASE salary_period
      WHEN 'month' THEN coalesce(salary_max, salary_min)::numeric
      WHEN 'year' THEN coalesce(salary_max, salary_min)::numeric / 12
      WHEN 'hour' THEN coalesce(salary_max, salary_min)::numeric * 160
    END * usd_rate
  )`;
}
