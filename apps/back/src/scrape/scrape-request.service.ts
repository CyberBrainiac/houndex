import { Injectable } from '@nestjs/common';
import { parseEnv } from '../common/config/env.js';
import { QueueSender } from '../common/queue/queue-sender.js';
import type { SiteQuery } from '../site-query/site-query.types.js';
import { siteQueueName } from './scrape-queues.js';
import type { SiteJobData } from './scrape-queues.js';

/**
 * Asks the worker to scrape a new site query at once (openspec change 261217-1325, SR12).
 * SearchRequestService calls it for a site query that was not active (openspec change 261223-0914,
 * SA11).
 */
@Injectable()
export class ScrapeRequestService {
  private readonly sites = new Set(parseEnv().SCRAPER_SITES);

  constructor(private readonly sender: QueueSender) {}

  /** Sends a query job to the queue of the site. A disabled site gets no job. */
  async requestNewQuery(
    siteQuery: Pick<SiteQuery, 'id' | 'site'>,
  ): Promise<void> {
    if (!this.sites.has(siteQuery.site)) return;
    const data: SiteJobData = {
      kind: 'query',
      site: siteQuery.site,
      siteQueryId: siteQuery.id,
    };
    await this.sender.send(siteQueueName(siteQuery.site), data, {
      singletonKey: `query-${siteQuery.id}`,
    });
  }
}
