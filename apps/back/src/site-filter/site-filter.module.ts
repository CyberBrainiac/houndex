import { Module } from '@nestjs/common';
import { SiteFilterController } from './site-filter.controller.js';
import { SiteFilterService } from './site-filter.service.js';

/** The site filter catalog (openspec change 261223-0912). */
@Module({
  controllers: [SiteFilterController],
  providers: [SiteFilterService],
  exports: [SiteFilterService],
})
export class SiteFilterModule {}
