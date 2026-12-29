import { Module } from '@nestjs/common';
import { ScrapeHealthController } from './scrape-health.controller.js';
import { ScrapeHealthService } from './scrape-health.service.js';
import { ScrapeStatusController } from './scrape-status.controller.js';
import { ScrapeStatusService } from './scrape-status.service.js';

// The scrape status of the API for the admin (openspec change 261217-1357, ST1) and for the
// check from outside (openspec change 261229-1510, SW1). PrismaService comes from the global
// DatabaseModule.
@Module({
  controllers: [ScrapeStatusController, ScrapeHealthController],
  providers: [ScrapeStatusService, ScrapeHealthService],
})
export class ScrapeStatusModule {}
