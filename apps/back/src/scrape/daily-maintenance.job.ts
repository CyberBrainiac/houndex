import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type {
  JobContext,
  JobHandler,
  JobQueueOptions,
} from '../common/queue/job-handler.js';

export const MAINTENANCE_QUEUE = 'scrape-maintenance';
/** 03:00 Kyiv time, when no cycle runs. */
export const MAINTENANCE_SCHEDULE = '0 3 * * *';
/** One more try 10 minutes later. */
export const MAINTENANCE_QUEUE_OPTIONS: JobQueueOptions = {
  retryLimit: 1,
  retryDelay: 600,
};
/** A snapshot older than this is deleted (docs/scraper-architecture.md §8.2). */
export const SNAPSHOT_KEEP_DAYS = 30;
/** The most rows of one delete statement: short statements keep the locks short. */
export const DELETE_BATCH = 500;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The daily maintenance of the scraper: it deletes the old snapshots
 * (openspec change 261217-1358, FM3). A later change adds the closing check of the postings
 * with a user status (FM4).
 */
@Injectable()
export class DailyMaintenanceJob implements JobHandler {
  readonly queue = MAINTENANCE_QUEUE;
  readonly queueOptions = MAINTENANCE_QUEUE_OPTIONS;
  readonly schedule = MAINTENANCE_SCHEDULE;
  private readonly logger = new Logger(MAINTENANCE_QUEUE);

  constructor(private readonly prisma: PrismaService) {}

  async handle(job: JobContext<unknown>): Promise<void> {
    // One limit for the whole job.
    const before = new Date(Date.now() - SNAPSHOT_KEEP_DAYS * DAY_MS);
    let deleted = 0;
    let count: number;
    do {
      // A stop of the worker ends the job between two statements. The retry deletes the rest.
      job.signal.throwIfAborted();
      count = await this.prisma.$executeRaw`
        DELETE FROM scrape_snapshot
        WHERE id IN (
          SELECT id FROM scrape_snapshot
          WHERE created_at < ${before}
          LIMIT ${DELETE_BATCH}
        )`;
      deleted += count;
    } while (count >= DELETE_BATCH);
    this.logger.log(`Old snapshots deleted: ${deleted}`);
  }
}
