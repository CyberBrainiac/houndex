import { Module } from '@nestjs/common';
import { SiteQueryModule } from '../site-query/site-query.module.js';
import { NoopSiteQueryRunner } from './noop-site-query-runner.js';
import { RunLogService } from './run-log.service.js';
import { SITE_QUERY_RUNNER } from './site-query-runner.js';
import { SnapshotService } from './snapshot.service.js';

/**
 * The providers that the site jobs of the worker inject (openspec change 261217-1325, SR5,
 * SR8). The change of the scrape engine binds the engine to SITE_QUERY_RUNNER.
 */
@Module({
  imports: [SiteQueryModule],
  providers: [
    RunLogService,
    { provide: SITE_QUERY_RUNNER, useClass: NoopSiteQueryRunner },
    // The snapshots of a block or a layout change (openspec change 261217-1330, SE7).
    SnapshotService,
  ],
  exports: [RunLogService, SITE_QUERY_RUNNER, SiteQueryModule],
})
export class ScrapeModule {}
