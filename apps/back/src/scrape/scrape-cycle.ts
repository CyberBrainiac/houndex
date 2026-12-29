import { kyivDay, parseKyivDateTime } from '@repo/shared';
import type { PrismaService } from '../common/database/prisma.service.js';
import type { QueueSender } from '../common/queue/queue-sender.js';
import type { ScrapeCycle } from '../generated/prisma/client.js';
import type { SiteId } from '../site-query/site-query.types.js';
import { CYCLE_HOURS, siteQueueName } from './scrape-queues.js';
import type { SiteJobData } from './scrape-queues.js';

// The two steps that start a cycle. The scheduled cycle and the manual cycle use them
// (openspec change 261223-1300, MC6).

/** A cycle is late when a site run is not finished 50 minutes after the slot (SR3). */
const DEADLINE_MS = 50 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/**
 * The start of the latest scheduled cycle with a deadline before `now`
 * (openspec change 261229-1510, SW2).
 */
export function lastDueSlot(now: Date): Date {
  for (const time of [now.getTime(), now.getTime() - DAY_MS]) {
    const day = kyivDay(new Date(time));
    for (const hour of CYCLE_HOURS.toReversed()) {
      const slot = parseKyivDateTime(`${day}T${hour}:00:00`);
      if (slot && slot.getTime() + DEADLINE_MS < now.getTime()) return slot;
    }
  }
  // The cycles of the day before are always due.
  throw new Error('No due cycle');
}

/** The row of the slot. `created` is false when the slot already had a row. */
export async function openCycle(
  prisma: PrismaService,
  slot: Date,
  now: Date,
): Promise<{ cycle: ScrapeCycle; created: boolean }> {
  // The unique index of `slot` lets only one of two parallel calls make the row.
  const { count } = await prisma.scrapeCycle.createMany({
    data: [
      {
        slot,
        startedAt: now,
        deadlineAt: new Date(slot.getTime() + DEADLINE_MS),
      },
    ],
    skipDuplicates: true,
  });
  const cycle = await prisma.scrapeCycle.findUniqueOrThrow({
    where: { slot },
  });
  return { cycle, created: count === 1 };
}

/** Sends one cycle job to the queue of each site. */
export async function sendCycleJobs(
  sender: QueueSender,
  sites: readonly SiteId[],
  cycleId: number,
): Promise<void> {
  for (const site of sites) {
    const data: SiteJobData = { kind: 'cycle', site, cycleId };
    // The stately queue keeps one queued job for each key, also after a retry (SR4).
    await sender.send(siteQueueName(site), data, {
      singletonKey: `cycle-${cycleId}`,
    });
  }
}
