import type { PrismaService } from '../../common/database/prisma.service.js';
import type { SiteId } from '../../site-query/site-query.types.js';

/**
 * The sites that ended the cycle: a `done` or `blocked` run. A failed run can still get a
 * retry, so it does not end the cycle. The status and the health of the cycle use this rule
 * (openspec changes 261217-1357, ST5, and 261229-1510, SW3).
 */
export async function endedSites(
  prisma: PrismaService,
  cycleId: number,
): Promise<ReadonlySet<SiteId>> {
  const runs = await prisma.scrapeRun.findMany({
    where: { cycleId, status: { in: ['done', 'blocked'] } },
    select: { site: true },
  });
  return new Set(runs.map((run) => run.site));
}
