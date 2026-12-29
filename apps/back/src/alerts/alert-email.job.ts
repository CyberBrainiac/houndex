import { Inject, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import { EmailError } from '../common/email/email-error.js';
import { EMAIL_SENDER } from '../common/email/email-sender.js';
import type { EmailSender } from '../common/email/email-sender.js';
import type {
  JobHandler,
  JobQueueOptions,
} from '../common/queue/job-handler.js';
import type { AlertRow } from './alert-template.js';
import { alertEmail } from './alert-template.js';

export const ALERT_EMAIL_QUEUE = 'alert-email';
/** Every 5 minutes. */
export const ALERT_EMAIL_SCHEDULE = '*/5 * * * *';
/** The next run is the retry (AE2). */
export const ALERT_EMAIL_QUEUE_OPTIONS: JobQueueOptions = { retryLimit: 0 };

/** The API key of Resend can send only from `digest.houndex.online` (AE7). */
const SENDER = 'Houndex alerts <alerts@digest.houndex.online>';
const RECIPIENT = 'support@houndex.online';
/** The most alerts in one email. */
const MAX_ALERTS = 50;

/**
 * Sends the new alerts of the outbox to the developer in one email
 * (openspec change 261229-1509, AE2–AE4, AE8).
 */
@Injectable()
export class AlertEmailJob implements JobHandler {
  readonly queue = ALERT_EMAIL_QUEUE;
  readonly queueOptions = ALERT_EMAIL_QUEUE_OPTIONS;
  readonly schedule = ALERT_EMAIL_SCHEDULE;
  private readonly logger = new Logger(ALERT_EMAIL_QUEUE);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(EMAIL_SENDER) private readonly sender: EmailSender,
  ) {}

  async handle(): Promise<void> {
    const alerts = await this.prisma.alertEvent.findMany({
      where: { sentAt: null },
      orderBy: { id: 'asc' },
      take: MAX_ALERTS,
    });
    const first = alerts[0];
    const last = alerts.at(-1);
    if (!first || !last) return;

    // Only data of the rows: a repeated send must have the same key and the same bytes (AE4).
    const message = {
      from: SENDER,
      to: RECIPIENT,
      // OutboxAlertService writes each row from an AlertEvent.
      ...alertEmail(alerts as unknown as AlertRow[]),
    };
    try {
      await this.sender.send(
        message,
        `${ALERT_EMAIL_QUEUE}/${first.id}-${last.id}-${alerts.length}`,
      );
    } catch (error) {
      if (!(error instanceof EmailError)) throw error;
      // The next run sends them. A new alert about the alerts could not go out (AE8).
      this.logger.warn(`${alerts.length} alerts wait: ${error.message}`);
      return;
    }
    await this.prisma.alertEvent.updateMany({
      where: { id: { in: alerts.map(({ id }) => id) } },
      data: { sentAt: new Date() },
    });
    this.logger.log(`${alerts.length} alerts sent`);
  }
}
