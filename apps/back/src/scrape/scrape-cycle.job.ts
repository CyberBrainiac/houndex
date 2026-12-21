import { Injectable, Logger } from '@nestjs/common';
import { parseEnv } from '../common/config/env.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type { JobHandler } from '../common/queue/job-handler.js';
import { QueueSender } from '../common/queue/queue-sender.js';
import {
  CYCLE_QUEUE,
  CYCLE_QUEUE_OPTIONS,
  CYCLE_SCHEDULE,
  siteQueueName,
} from './scrape-queues.js';
import type { SiteJobData } from './scrape-queues.js';

const HOUR_MS = 3_600_000;
/** A cycle is late when a site run is not finished 50 minutes after the slot (SR3). */
const DEADLINE_MS = 50 * 60_000;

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
    await this.prisma.scrapeCycle.createMany({
      data: [
        {
          slot,
          startedAt: now,
          deadlineAt: new Date(slot.getTime() + DEADLINE_MS),
        },
      ],
      skipDuplicates: true,
    });
    const cycle = await this.prisma.scrapeCycle.findUniqueOrThrow({
      where: { slot },
    });
    for (const site of this.sites) {
      const data: SiteJobData = { kind: 'cycle', site, cycleId: cycle.id };
      // The stately queue keeps one queued job for each key, also after a retry (SR4).
      await this.sender.send(siteQueueName(site), data, {
        singletonKey: `cycle-${cycle.id}`,
      });
    }
    this.logger.log(
      `Cycle ${cycle.id} started: ${this.sites.join(', ') || 'no site'}`,
    );
  }
}
