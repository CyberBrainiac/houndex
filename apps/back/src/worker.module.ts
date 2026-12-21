import { Module } from '@nestjs/common';
import { DatabaseModule } from './common/database/database.module.js';
import { PROCESS_NAME, ShutdownLog } from './common/lifecycle/shutdown-log.js';
import { QueueModule } from './common/queue/queue.module.js';
import type { JobHandlerProvider } from './common/queue/queue.module.js';
import { SiteQueryModule } from './site-query/site-query.module.js';

/**
 * The one list of the job handlers of the worker. A feature that adds a job adds its handler
 * here (openspec change 261217-1319, JW2).
 */
const handlers: JobHandlerProvider[] = [];

/** The root module of the worker process: no HTTP server (openspec change 261217-1319, JW1). */
@Module({
  imports: [DatabaseModule, SiteQueryModule, QueueModule.forWorker(handlers)],
  providers: [{ provide: PROCESS_NAME, useValue: 'Worker' }, ShutdownLog],
})
export class WorkerModule {}
