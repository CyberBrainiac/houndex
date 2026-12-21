import { Logger } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import { deleteSiteCommand } from './delete-site-data.js';

// The command that deletes the data of a site (openspec change 261217-1343, DO11). Run it in
// the worker container after the site is removed from SCRAPER_SITES:
// `node dist/vacancy/delete-site-data.cli.js dou`. It needs DATABASE_URL.

let prisma: PrismaService | undefined;
try {
  prisma = new PrismaService();
  process.exitCode = await deleteSiteCommand(process.argv.slice(2), prisma);
} catch (error) {
  // The message only: the stack is of no use here.
  Logger.error(
    error instanceof Error ? error.message : 'Unknown error',
    'DeleteSiteData',
  );
  process.exitCode = 1;
} finally {
  await prisma?.$disconnect();
}
