import { Logger } from '@nestjs/common';
import type { PrismaClient } from '../generated/prisma/client.js';
import { SITE_IDS } from '../site-query/site-query.types.js';
import type { SiteId } from '../site-query/site-query.types.js';

// The deletion of the data of a site, when the site asks to stop
// (openspec change 261217-1343, DO11; docs/scraper-architecture.md §2).

const CONTEXT = 'DeleteSiteData';

/** A deletion with many rows can take longer than the default 5 s of a transaction. */
const TRANSACTION_TIMEOUT_MS = 120_000;

/** The numbers of the deleted rows. */
export interface SiteDataCounts {
  readonly matches: number;
  readonly postings: number;
  readonly vacancies: number;
  readonly snapshots: number;
}

function isSite(value: string | undefined): value is SiteId {
  return SITE_IDS.includes(value as SiteId);
}

/**
 * Deletes in one transaction the matches and the postings of the site, the vacancies that have
 * no posting left, and the snapshots of the site. The user statuses go with their vacancies
 * (openspec change 261223-0916, VS7). The site queries stay.
 */
export function deleteSiteData(
  prisma: PrismaClient,
  site: SiteId,
): Promise<SiteDataCounts> {
  return prisma.$transaction(
    async (tx) => {
      const rows = await tx.vacancyPosting.findMany({
        where: { site },
        select: { vacancyId: true },
        distinct: ['vacancyId'],
      });
      const vacancyIds = rows.map((row) => row.vacancyId);
      const matches = await tx.postingMatch.deleteMany({
        where: { posting: { site } },
      });
      const postings = await tx.vacancyPosting.deleteMany({ where: { site } });
      // One array parameter: a list of many IDs does not reach the parameter limit.
      const vacancies = await tx.$executeRaw`
        DELETE FROM vacancy v
        WHERE v.id = ANY(${vacancyIds}::int[])
          AND NOT EXISTS (SELECT 1 FROM vacancy_posting p WHERE p.vacancy_id = v.id)`;
      const snapshots = await tx.scrapeSnapshot.deleteMany({ where: { site } });
      return {
        matches: matches.count,
        postings: postings.count,
        vacancies,
        snapshots: snapshots.count,
      };
    },
    { timeout: TRANSACTION_TIMEOUT_MS },
  );
}

/**
 * The delete command: `node dist/vacancy/delete-site-data.cli.js <site>`. It gives the exit
 * code: 1 and no deletion when the argument is not a site.
 */
export async function deleteSiteCommand(
  args: readonly string[],
  prisma: PrismaClient,
): Promise<number> {
  const [site, ...rest] = args;
  if (rest.length > 0 || !isSite(site)) {
    // The usage only: the argument is not repeated in the log.
    Logger.error(
      `Usage: node dist/vacancy/delete-site-data.cli.js <${SITE_IDS.join('|')}>`,
      CONTEXT,
    );
    return 1;
  }
  const counts = await deleteSiteData(prisma, site);
  Logger.log(
    `Deleted the data of ${site}: ${counts.postings} postings, ${counts.matches} matches, ${counts.vacancies} vacancies, ${counts.snapshots} snapshots`,
    CONTEXT,
  );
  return 0;
}
