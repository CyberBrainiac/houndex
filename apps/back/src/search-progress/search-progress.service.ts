import { Injectable } from '@nestjs/common';
import type { SearchState, SiteSearchProgress } from '@repo/shared';
import { parseEnv } from '../common/config/env.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { QueueSender } from '../common/queue/queue-sender.js';
import { siteQueueName } from '../scrape/scrape-queues.js';
import { isFreshSiteQuery } from '../site-query/fresh-site-query.js';
import type { SiteId } from '../site-query/site-query.types.js';

/** The search progress of a customer (openspec change 261223-1516, PG1–PG5). */
@Injectable()
export class SearchProgressService {
  /** The enabled sites: the back app needs the value of the worker. */
  private readonly sites = parseEnv().SCRAPER_SITES;

  constructor(
    private readonly prisma: PrismaService,
    private readonly sender: QueueSender,
  ) {}

  /** One item for each enabled site that the active search requests of the customer use. */
  async progress(userId: string): Promise<SiteSearchProgress[]> {
    // The open jobs first: a search that ends between the 2 reads is then not `failed` (PG4).
    const openSites = await this.openSites();
    // The site queries of the customer only (SEC-01.1).
    const siteQueries = await this.prisma.siteQuery.findMany({
      where: {
        links: {
          some: { endedAt: null, searchRequest: { userId, deletedAt: null } },
        },
      },
      select: { site: true, lastScrapedAt: true },
    });
    const now = new Date();
    return this.sites.flatMap((site) => {
      const ofSite = siteQueries.filter((query) => query.site === site);
      if (ofSite.length === 0) return [];
      const queriesTotal = ofSite.length;
      const queriesDone = ofSite.filter((query) =>
        isFreshSiteQuery(query, now),
      ).length;
      const notDone: SearchState = openSites.has(site) ? 'searching' : 'failed';
      const state = queriesDone === queriesTotal ? 'done' : notDone;
      return [{ site, state, queriesDone, queriesTotal }];
    });
  }

  /** The enabled sites with a job that waits, runs or gets a retry (PG5). */
  private async openSites(): Promise<ReadonlySet<SiteId>> {
    const isOpen = await Promise.all(
      this.sites.map((site) => this.sender.hasOpenJobs(siteQueueName(site))),
    );
    return new Set(this.sites.filter((_, i) => isOpen[i]));
  }
}
