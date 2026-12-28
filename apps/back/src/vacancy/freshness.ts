import { Prisma } from '../generated/prisma/client.js';

// The fresh vacancy (MVP-04): one rule and one constant for all parts of the scraper
// (openspec change 261217-1358, FM1, FM2). Freshness is computed on read.

/** A vacancy is fresh for 14 days after its last update on the site, or its publication. */
export const FRESH_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The dates of a posting that the rule reads. */
export interface FreshnessDates {
  readonly publishedAt: Date;
  readonly siteUpdatedAt: Date | null;
}

/** `now` minus FRESH_DAYS days: a fresh date is after it. */
export function freshSince(now: Date): Date {
  return new Date(now.getTime() - FRESH_DAYS * DAY_MS);
}

/** True when the update date of the site, else the publication date, is after freshSince(now). */
export function isFreshPosting(posting: FreshnessDates, now: Date): boolean {
  const date = posting.siteUpdatedAt ?? posting.publishedAt;
  return date.getTime() > freshSince(now).getTime();
}

/**
 * The rule of isFreshPosting() as a SQL condition of `vacancy_posting`, with the time as a
 * parameter (SEC-03.1). The columns have no table alias, so use it in a query with one table
 * of postings. The index `vacancy_posting_fresh_idx` has the same expression.
 */
export function freshPostingSql(now: Date): Prisma.Sql {
  return Prisma.sql`coalesce(site_updated_at, published_at) > ${freshSince(now)}`;
}
