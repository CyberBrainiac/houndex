import { Logger, Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import { AlertEmailJob } from './alerts/alert-email.job.js';
import { AlertsModule } from './alerts/alerts.module.js';
import type { Env } from './common/config/env.js';
import { DatabaseModule } from './common/database/database.module.js';
import {
  canSendEmail,
  EMAIL_OFF_TEXT,
  EmailModule,
} from './common/email/email.module.js';
import { PROCESS_NAME, ShutdownLog } from './common/lifecycle/shutdown-log.js';
import { QueueModule } from './common/queue/queue.module.js';
import type { JobHandlerProvider } from './common/queue/queue.module.js';
import { CurrencyRateJob } from './currency-rate/currency-rate.job.js';
import { CurrencyRateModule } from './currency-rate/currency-rate.module.js';
import { EmailDigestJob } from './email-digest/email-digest.job.js';
import { EmailDigestModule } from './email-digest/email-digest.module.js';
import { DailyMaintenanceJob } from './scrape/daily-maintenance.job.js';
import { ScrapeCycleJob } from './scrape/scrape-cycle.job.js';
import { ScrapeDeadJob } from './scrape/scrape-dead.job.js';
import { siteJobProvider } from './scrape/scrape-site.job.js';
import { ScrapeModule } from './scrape/scrape.module.js';
import { StaleCheckJob } from './scrape/stale-check.job.js';
import { SiteQueryModule } from './site-query/site-query.module.js';

/**
 * The one list of the job handlers of the worker. A feature that adds a job adds its handler
 * here (openspec change 261217-1319, JW2). The site jobs depend on SCRAPER_SITES
 * (openspec change 261217-1325, SR5). The dead-letter job of the site queues
 * (openspec change 261217-1355, AL6). The stale check (openspec change 261217-1357, ST7). The
 * daily maintenance (openspec change 261217-1358, FM3). The daily currency rates
 * (openspec change 261223-0915, CR4). The daily email digest (openspec change 261226-1415, ED10).
 * The emails of the alerts (openspec change 261229-1509, AE6).
 */
export function workerHandlers(env: Env): JobHandlerProvider[] {
  return [
    ScrapeCycleJob,
    ScrapeDeadJob,
    StaleCheckJob,
    DailyMaintenanceJob,
    CurrencyRateJob,
    ...(canSendEmail(env) ? [EmailDigestJob, AlertEmailJob] : []),
    ...env.SCRAPER_SITES.map(siteJobProvider),
  ];
}

/**
 * The modules whose providers the job handlers inject (openspec change 261217-1325, SR5).
 * AlertsModule gives ALERT_PORT (openspec change 261217-1355, AL1). CurrencyRateModule gives
 * CurrencyRateReader (openspec change 261223-1521, CA3). EmailModule gives
 * EMAIL_SENDER, and EmailDigestModule gives the feed (openspec change 261226-1415).
 */
const handlerModules = [
  ScrapeModule,
  AlertsModule,
  CurrencyRateModule,
  EmailModule,
  EmailDigestModule,
];

/** The root module of the worker process: no HTTP server (openspec change 261217-1319, JW1). */
@Module({})
export class WorkerModule {
  /** The worker for the env: bootstrapWorker() calls it after the env check (SR5). */
  static register(env: Env): DynamicModule {
    if (!canSendEmail(env)) new Logger('Worker').log(EMAIL_OFF_TEXT);
    return {
      module: WorkerModule,
      imports: [
        DatabaseModule,
        SiteQueryModule,
        QueueModule.forWorker(workerHandlers(env), handlerModules),
      ],
      providers: [{ provide: PROCESS_NAME, useValue: 'Worker' }, ShutdownLog],
    };
  }
}
