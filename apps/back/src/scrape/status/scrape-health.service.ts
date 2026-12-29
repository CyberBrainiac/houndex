import { Injectable } from '@nestjs/common';
import { parseEnv } from '../../common/config/env.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { lastDueSlot } from '../scrape-cycle.js';
import { endedSites } from './cycle-state.js';

/** The health of the scheduled cycle (openspec change 261229-1510, SW2, SW3). */
@Injectable()
export class ScrapeHealthService {
  /** The enabled sites: the back app needs the value of the worker. */
  private readonly sites = parseEnv().SCRAPER_SITES;

  constructor(private readonly prisma: PrismaService) {}

  /** True when the due cycle has a row and each enabled site ended it. */
  async dueCycleEnded(): Promise<boolean> {
    const cycle = await this.prisma.scrapeCycle.findUnique({
      where: { slot: lastDueSlot(new Date()) },
      select: { id: true },
    });
    if (!cycle) return false;
    const ended = await endedSites(this.prisma, cycle.id);
    return this.sites.every((site) => ended.has(site));
  }
}
