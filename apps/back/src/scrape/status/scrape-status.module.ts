import { Module } from '@nestjs/common';
import { ScrapeStatusController } from './scrape-status.controller.js';
import { ScrapeStatusService } from './scrape-status.service.js';

// The scrape status of the API (openspec change 261217-1357, ST1). PrismaService comes from
// the global DatabaseModule.
@Module({
  controllers: [ScrapeStatusController],
  providers: [ScrapeStatusService],
})
export class ScrapeStatusModule {}
