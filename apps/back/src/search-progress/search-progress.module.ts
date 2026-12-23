import { Module } from '@nestjs/common';
import { ScrapeRequestModule } from '../scrape/scrape-request.module.js';
import { SearchProgressController } from './search-progress.controller.js';
import { SearchProgressService } from './search-progress.service.js';

/** The search progress of a customer (openspec change 261223-1516). */
@Module({
  // The queue of the API (openspec change 261223-0914, SA12).
  imports: [ScrapeRequestModule],
  controllers: [SearchProgressController],
  providers: [SearchProgressService],
})
export class SearchProgressModule {}
