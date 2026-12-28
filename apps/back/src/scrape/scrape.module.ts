import { Module } from '@nestjs/common';
import { safeFetch } from '../common/outbound/index.js';
import { SiteFilterModule } from '../site-filter/site-filter.module.js';
import { SiteQueryModule } from '../site-query/site-query.module.js';
import { IngestService } from '../vacancy/ingest.service.js';
import { VacancyModule } from '../vacancy/vacancy.module.js';
import { AdapterRegistry, SITE_ADAPTERS } from './engine/adapter-registry.js';
import { ScrapeEngine } from './engine/scrape-engine.js';
import type { SiteAdapter } from './engine/site-adapter.js';
import { VACANCY_SINK } from './engine/vacancy-sink.js';
import { RunLogService } from './run-log.service.js';
import {
  SAVED_PAGES_FOLDER,
  SavedPagesService,
} from './saved-pages.service.js';
import { SAFE_FETCH } from './scrape-fetcher.js';
import { SITE_QUERY_RUNNER } from './site-query-runner.js';
import { DjinniAdapter } from './sites/djinni/djinni.adapter.js';
import { DouAdapter } from './sites/dou/dou.adapter.js';
import { HappyMondayAdapter } from './sites/happymonday/happymonday.adapter.js';
import { SnapshotService } from './snapshot.service.js';

/**
 * The adapter of each site. An adapter change adds its adapter here, and its host to
 * ALLOWED_HOSTS (openspec change 261217-1331, EN1, EN3).
 */
const siteAdapters: SiteAdapter[] = [
  new HappyMondayAdapter(),
  new DouAdapter(),
  new DjinniAdapter(),
];

/**
 * The providers that the site jobs of the worker inject (openspec change 261217-1325, SR5,
 * SR8). The scrape engine is the runner of the site queries (openspec change 261217-1331, EN5).
 */
@Module({
  // SiteFilterModule: the parameters of the filters (openspec change 261223-0913, FR3).
  imports: [SiteFilterModule, SiteQueryModule, VacancyModule],
  providers: [
    RunLogService,
    // The snapshots of a block or a layout change (openspec change 261217-1330, SE7).
    SnapshotService,
    // The pages of the sites as files, in development (openspec change 261223-1517).
    {
      provide: SavedPagesService,
      useFactory: () => new SavedPagesService(SAVED_PAGES_FOLDER),
    },
    { provide: SITE_ADAPTERS, useValue: siteAdapters },
    // The start check of the adapters of the enabled sites (EN3).
    AdapterRegistry,
    // The vacancy ingest saves the drafts of the engine (openspec change 261217-1337, VI2).
    { provide: VACANCY_SINK, useExisting: IngestService },
    { provide: SAFE_FETCH, useValue: safeFetch },
    ScrapeEngine,
    { provide: SITE_QUERY_RUNNER, useExisting: ScrapeEngine },
  ],
  exports: [RunLogService, SITE_QUERY_RUNNER, SiteQueryModule],
})
export class ScrapeModule {}
