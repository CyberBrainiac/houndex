import { ErrorCodes } from '@repo/shared';
import { CustomException } from '../common/errors/custom.exception.js';
import { Prisma } from '../generated/prisma/client.js';

// The access of a customer to a vacancy (SEC-01.1) (openspec changes 261223-0916, VS6;
// 261223-0917, VA7).

/**
 * The links of the customer that found a posting, as joins after `vacancy_posting p`: the match
 * `m`, the link `l` and the search request `r`. An ended link counts only for the postings that
 * its site query found before the end of the link.
 */
export function foundByJoinSql(userId: string): Prisma.Sql {
  return Prisma.sql`
    JOIN posting_match m ON m.posting_id = p.id
    JOIN search_request_site_query l ON l.site_query_id = m.site_query_id
      AND (l.ended_at IS NULL OR m.created_at <= l.ended_at)
    JOIN search_request r ON r.id = l.search_request_id
      AND r.user_id = ${userId}::uuid`;
}

/**
 * True when the customer has a status for the vacancy, or when a link of the customer found it.
 * Use it in a query with `vacancy v`.
 */
export function vacancyAccessSql(userId: string): Prisma.Sql {
  return Prisma.sql`(
    EXISTS (
      SELECT 1 FROM user_vacancy uv
      WHERE uv.user_id = ${userId}::uuid AND uv.vacancy_id = v.id
    )
    OR EXISTS (
      SELECT 1 FROM vacancy_posting p ${foundByJoinSql(userId)}
      WHERE p.vacancy_id = v.id
    )
  )`;
}

export function vacancyNotFound(vacancyId: number): CustomException {
  return new CustomException(
    ErrorCodes.RESOURCE_NOT_FOUND,
    `Vacancy ${vacancyId} not found`,
  );
}

/** Throws 404 for a vacancy that is missing or that the customer has no access to (SEC-01.2). */
export async function checkVacancyAccess(
  db: Prisma.TransactionClient,
  userId: string,
  vacancyId: number,
): Promise<void> {
  const found = await db.$queryRaw<unknown[]>`
    SELECT v.id FROM vacancy v
    WHERE v.id = ${vacancyId} AND ${vacancyAccessSql(userId)}`;
  if (found.length === 0) throw vacancyNotFound(vacancyId);
}
