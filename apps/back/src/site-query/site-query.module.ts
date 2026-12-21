import { Module } from '@nestjs/common';
import { SiteQueryService } from './site-query.service.js';

/** The shared site queries of the API and the worker (openspec change 261217-1324). */
@Module({
  providers: [SiteQueryService],
  exports: [SiteQueryService],
})
export class SiteQueryModule {}
