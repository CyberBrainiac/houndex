import { Module } from '@nestjs/common';
import { ScrapeRequestModule } from '../scrape/scrape-request.module.js';
import { SiteFilterModule } from '../site-filter/site-filter.module.js';
import { SiteQueryModule } from '../site-query/site-query.module.js';
import { SearchRequestController } from './search-request.controller.js';
import { SearchRequestService } from './search-request.service.js';

/** The search requests of the customers (openspec change 261223-0914). */
@Module({
  imports: [ScrapeRequestModule, SiteFilterModule, SiteQueryModule],
  controllers: [SearchRequestController],
  providers: [SearchRequestService],
})
export class SearchRequestModule {}
