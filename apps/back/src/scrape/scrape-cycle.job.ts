import { Injectable, Logger } from '@nestjs/common';
import { parseEnv } from '../common/config/env.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type { JobHandler } from '../common/queue/job-handler.js';
import { QueueSender } from '../common/queue/queue-sender.js';
import { openCycle, sendCycleJobs } from './scrape-cycle.js';
import {
  CYCLE_QUEUE,
  CYCLE_QUEUE_OPTIONS,
  CYCLE_SCHEDULE,
} from './scrape-queues.js';

const HOUR_MS = 3_600_000;

/**
 * Starts a cycle at 10:00 and 18:00 Kyiv time: one `scrape_cycle` row for each hour, and one
 * cycle job for each enabled site (openspec change 261217-1325, SR3).
 */
@Injectable()
export class ScrapeCycleJob implements JobHandler {
  readonly queue = CYCLE_QUEUE;
  readonly queueOptions = CYCLE_QUEUE_OPTIONS;
  readonly schedule = CYCLE_SCHEDULE;
  private readonly sites = parseEnv().SCRAPER_SITES;
  private readonly logger = new Logger(CYCLE_QUEUE);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sender: QueueSender,
  ) {}

  async handle(): Promise<void> {
    const now = new Date();
    // The offset of Kyiv time is whole hours, so the UTC hour is also the Kyiv hour.
    const slot = new Date(Math.floor(now.getTime() / HOUR_MS) * HOUR_MS);
    // A retry in the same hour finds the row of its cycle.
    const { cycle } = await openCycle(this.prisma, slot, now);
    await sendCycleJobs(this.sender, this.sites, cycle.id);
    this.logger.log(
      `Cycle ${cycle.id} started: ${this.sites.join(', ') || 'no site'}`,
    );
  }
}
