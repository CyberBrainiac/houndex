import { Module } from '@nestjs/common';
import { QueueModule } from '../common/queue/queue.module.js';
import { SITE_IDS } from '../site-query/site-query.types.js';
import { siteQueueDefinitions } from './scrape-queues.js';
import { ScrapeRequestService } from './scrape-request.service.js';

/**
 * The jobs that the API sends to the worker: the query job of a new site query, and the one
 * send-only queue of the API for the other senders (openspec change 261223-0914, SA12).
 */
@Module({
  imports: [
    // The queues of all sites, because this file reads no env when it is imported. No
    // connection until the first send (openspec change 261217-1325, SR12).
    QueueModule.forApi(siteQueueDefinitions(SITE_IDS)),
  ],
  providers: [ScrapeRequestService],
  exports: [QueueModule, ScrapeRequestService],
})
export class ScrapeRequestModule {}
