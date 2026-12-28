import { Logger } from '@nestjs/common';
import { PrismaService } from './common/database/prisma.service.js';
import { seedSiteFilterCatalogs } from './site-filter/site-filter.seed.js';
import { seedSiteQueries } from './site-query/site-query.seed.js';
import { SiteQueryService } from './site-query/site-query.service.js';

// The seed of the database: `pnpm --filter back db:seed` builds the back app and runs
// `node dist/seed.js`, the `migrations.seed` command of prisma.config.ts
// (openspec change 261217-1324, SQ7). It needs DATABASE_URL. It also writes the first versions
// of the site filter catalog (openspec change 261223-0912, SF10).

let prisma: PrismaService | undefined;
try {
  prisma = new PrismaService();
  const count = await seedSiteQueries(new SiteQueryService(prisma));
  Logger.log(`Pinned test site queries: ${count}`, 'Seed');
  const catalogs = await seedSiteFilterCatalogs(prisma);
  Logger.log(`New site filter catalogs: ${catalogs}`, 'Seed');
} catch (error) {
  // The message only: the stack is of no use here.
  Logger.error(
    error instanceof Error ? error.message : 'Unknown error',
    'Seed',
  );
  process.exitCode = 1;
} finally {
  await prisma?.$disconnect();
}
