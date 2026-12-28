import type { PrismaService } from '../../src/common/database/prisma.service.js';
import type { Prisma } from '../../src/generated/prisma/client.js';

type PostingFields = Partial<Prisma.VacancyPostingUncheckedCreateInput>;

/**
 * Adds an active posting of `dou` with the given fields. With no `vacancyId`, it also makes the
 * vacancy (openspec change 261223-0916).
 */
export async function addPosting(
  prisma: PrismaService,
  fields: PostingFields = {},
): Promise<{ id: number; vacancyId: number }> {
  const now = new Date();
  const count = await prisma.vacancyPosting.count();
  const externalId = `p${count + 1}`;
  const vacancyId =
    fields.vacancyId ??
    (
      await prisma.vacancy.create({
        data: { lastSeenAt: now, dedupKey: `test:${externalId}` },
      })
    ).id;
  return prisma.vacancyPosting.create({
    data: {
      site: 'dou',
      externalId,
      url: `https://jobs.dou.ua/vacancies/${externalId}/`,
      title: `Developer ${externalId}`,
      description: 'Text',
      raw: { id: externalId },
      contentHash: '0'.repeat(64),
      publishedAt: now,
      firstSeenAt: now,
      lastSeenAt: now,
      contentChangedAt: now,
      ...fields,
      vacancyId,
    },
    select: { id: true, vacancyId: true },
  });
}
