import { Injectable } from '@nestjs/common';
import { ErrorCodes } from '@repo/shared';
import { parseEnv } from '../common/config/env.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { CustomException } from '../common/errors/custom.exception.js';
import { QueueSender } from '../common/queue/queue-sender.js';
import type { SiteId } from '../site-query/site-query.types.js';
import { openCycle, sendCycleJobs } from './scrape-cycle.js';
import { siteQueueName } from './scrape-queues.js';

const MINUTE_MS = 60_000;

/** The response of the start: the new cycle and the sites that got a job (MC2). */
export interface StartedCycle {
  cycleId: number;
  sites: readonly SiteId[];
}

/** Starts a cycle for the admin, one scrape at a time (openspec change 261223-1300). */
@Injectable()
export class ManualCycleService {
  /** The enabled sites: the back app needs the value of the worker. */
  private readonly sites = parseEnv().SCRAPER_SITES;

  constructor(
    private readonly prisma: PrismaService,
    private readonly sender: QueueSender,
  ) {}

  async start(): Promise<StartedCycle> {
    // A job that waits, runs or gets a retry: the scrape is not finished (MC3).
    for (const site of this.sites) {
      if (await this.sender.hasOpenJobs(siteQueueName(site))) {
        throw new CustomException(ErrorCodes.SCRAPE_IN_PROGRESS);
      }
    }
    const now = new Date();
    // The minute, not the hour: a second start in the hour is a new cycle (MC5).
    const slot = new Date(Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS);
    const { cycle, created } = await openCycle(this.prisma, slot, now);
    // A parallel request made the row first (MC5).
    if (!created) throw new CustomException(ErrorCodes.SCRAPE_IN_PROGRESS);
    await sendCycleJobs(this.sender, this.sites, cycle.id);
    return { cycleId: cycle.id, sites: this.sites };
  }
}
