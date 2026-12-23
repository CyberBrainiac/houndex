import { Prisma } from '../generated/prisma/client.js';

/**
 * The access of a customer to a vacancy as a SQL condition (SEC-01.1) (openspec change
 * 261223-0916, VS6). True when the customer has a status for it, or when a site query of their
 * search requests found it. An ended link counts for the postings that the site query found
 * before the end of the link. Use it in a query with `vacancy v`.
 */
export function vacancyAccessSql(userId: string): Prisma.Sql {
  return Prisma.sql`(
    EXISTS (
      SELECT 1 FROM user_vacancy uv
      WHERE uv.user_id = ${userId}::uuid AND uv.vacancy_id = v.id
    )
    OR EXISTS (
      SELECT 1
      FROM vacancy_posting p
      JOIN posting_match m ON m.posting_id = p.id
      JOIN search_request_site_query l ON l.site_query_id = m.site_query_id
      JOIN search_request r ON r.id = l.search_request_id
      WHERE p.vacancy_id = v.id
        AND r.user_id = ${userId}::uuid
        AND (l.ended_at IS NULL OR m.created_at <= l.ended_at)
    )
  )`;
}
