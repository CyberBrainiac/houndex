import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type { AlertEvent, AlertPort } from './alert-port.js';
import { alertDedupKey } from './alert-port.js';

/**
 * The outbox of the alerts: a row of `alert_event` and one log line for each new dedup key
 * (openspec change 261217-1355, AL2–AL4). AlertEmailJob sends the rows.
 */
@Injectable()
export class OutboxAlertService implements AlertPort {
  private readonly logger = new Logger(OutboxAlertService.name);

  constructor(private readonly prisma: PrismaService) {}

  async send(event: AlertEvent): Promise<void> {
    const dedupKey = alertDedupKey(event);
    // skipDuplicates is ON CONFLICT DO NOTHING: dedup_key is the only unique column apart
    // from the ID. A repeated event writes no row and no log line.
    const { count } = await this.prisma.alertEvent.createMany({
      data: [
        {
          type: event.type,
          level: event.level,
          site: event.site,
          cycleId: event.cycleId,
          runId: event.runId,
          dedupKey,
          details: event.details,
          createdAt: new Date(),
        },
      ],
      skipDuplicates: true,
    });
    if (count === 0) return;
    const line = {
      event: 'alert',
      message: `Alert ${event.type}`,
      level: event.level,
      site: event.site,
      cycleId: event.cycleId,
      runId: event.runId,
      details: event.details,
    };
    if (event.level === 'critical') this.logger.error(line);
    else this.logger.warn(line);
  }
}
