import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { kyivDay } from '@repo/shared';
import { ALERT_PORT } from '../alerts/alert-port.js';
import type { AlertLevel, AlertPort } from '../alerts/alert-port.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { EmailError } from '../common/email/email-error.js';
import type { EmailErrorKind } from '../common/email/email-error.js';
import { EMAIL_SENDER } from '../common/email/email-sender.js';
import type {
  EmailMessage,
  EmailSender,
} from '../common/email/email-sender.js';
import type {
  JobContext,
  JobHandler,
  JobQueueOptions,
} from '../common/queue/job-handler.js';
import { Prisma } from '../generated/prisma/client.js';
import { VacancyFeedService } from '../vacancy-feed/vacancy-feed.service.js';
import { digestEmail } from './digest-template.js';

export const EMAIL_DIGEST_QUEUE = 'email-digest';
/** 19:00 Kyiv time: the 18:00 cycle stops before 18:50 (ED1). */
export const EMAIL_DIGEST_SCHEDULE = '0 19 * * *';
/** Four more tries, one each 15 minutes: the last one is at about 20:00. */
export const EMAIL_DIGEST_QUEUE_OPTIONS: JobQueueOptions = {
  retryLimit: 4,
  retryDelay: 900,
  expireInSeconds: 1800,
};

/** The origin of the front app, for the links of the email. */
export const DIGEST_APP_ORIGIN = Symbol('DIGEST_APP_ORIGIN');

const SENDER = 'Houndex <vacancies@digest.houndex.online>';
const REPLY_TO = 'support@houndex.online';
/** Gmail cuts an email of more than about 102 KB (ED9). */
const MAX_VACANCIES = 20;
/** A match gets its time before its transaction ends: the query can miss the last ones (ED3). */
const PERIOD_DELAY_MS = 5 * 60 * 1000;
/** So many temporary errors in a row are a problem of the email service (ED6). */
const MAX_TEMPORARY_ERRORS = 3;

/** A customer with the digest on and with no finished digest of the day. */
interface DigestCustomer {
  readonly userId: string;
  readonly email: string;
  /** The start of the digest period. */
  readonly after: Date;
  /** The digest that an earlier try saved, or `null`. */
  readonly digestId: string | null;
  readonly message: EmailMessage | null;
}

/** An email that is ready to send. */
interface ReadyDigest {
  readonly id: string;
  readonly message: EmailMessage;
}

/** One run: the day in Kyiv and the end of the digest period. */
interface DigestRun {
  readonly day: string;
  readonly until: Date;
}

/** The value of a `date` column. */
function dateOf(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

/**
 * Sends the new vacancies of the day to each customer with the digest on
 * (openspec change 261226-1415, ED1–ED7). design.md §3 has the steps of one run.
 */
@Injectable()
export class EmailDigestJob implements JobHandler {
  readonly queue = EMAIL_DIGEST_QUEUE;
  readonly queueOptions = EMAIL_DIGEST_QUEUE_OPTIONS;
  readonly schedule = EMAIL_DIGEST_SCHEDULE;
  private readonly logger = new Logger(EMAIL_DIGEST_QUEUE);

  constructor(
    private readonly prisma: PrismaService,
    private readonly feed: VacancyFeedService,
    @Inject(EMAIL_SENDER) private readonly sender: EmailSender,
    @Inject(ALERT_PORT) private readonly alerts: AlertPort,
    @Inject(DIGEST_APP_ORIGIN) private readonly appOrigin: string,
  ) {}

  async handle({ signal }: Pick<JobContext<unknown>, 'signal'>): Promise<void> {
    const now = new Date();
    const run: DigestRun = {
      day: kyivDay(now),
      until: new Date(now.getTime() - PERIOD_DELAY_MS),
    };
    await this.closeOldDigests(run.day);

    const counts = { sent: 0, failed: 0, waiting: 0 };
    let temporaryInRow = 0;
    for (const customer of await this.readCustomers(run.day)) {
      signal.throwIfAborted();
      const digest = await this.prepare(customer, run);
      if (!digest) continue;

      const error = await this.send(digest);
      if (!error) {
        counts.sent += 1;
        temporaryInRow = 0;
      } else if (error === 'temporary') {
        counts.waiting += 1;
        temporaryInRow += 1;
        if (temporaryInRow === MAX_TEMPORARY_ERRORS) break;
      } else {
        counts.failed += 1;
        temporaryInRow = 0;
        if (error !== 'message') {
          // The next email fails too, and a retry of today does not help (ED6).
          await this.alert(run.day, error, 'critical');
          counts.waiting = 0;
          break;
        }
      }
    }

    this.logger.log(
      `Email digests of ${run.day}: ${counts.sent} sent, ${counts.failed} failed`,
    );
    if (counts.waiting > 0) {
      throw new Error(`${counts.waiting} email digests wait for a retry`);
    }
  }

  /** A digest that no try of its day sent is too old. Its vacancies come in the next one (ED3). */
  private async closeOldDigests(day: string): Promise<void> {
    const { count } = await this.prisma.emailDigest.updateMany({
      where: { status: 'pending', day: { lt: dateOf(day) } },
      data: {
        status: 'failed',
        errorKind: 'temporary',
        message: Prisma.DbNull,
      },
    });
    if (count > 0) await this.alert(day, 'temporary', 'warning');
  }

  /** The customers of the day. Who waits longest for a digest comes first (ED7). */
  private readCustomers(day: string): Promise<DigestCustomer[]> {
    return this.prisma.$queryRaw<DigestCustomer[]>`
      SELECT s.user_id AS "userId", u.email,
        greatest(s.email_digest_since, last.found_until) AS after,
        today.id AS "digestId", today.message
      FROM notification_setting s
      JOIN app_user u ON u.id = s.user_id
      CROSS JOIN LATERAL (
        SELECT max(d.found_until) AS found_until
        FROM email_digest d
        WHERE d.user_id = s.user_id AND d.status = 'sent'
      ) AS last
      LEFT JOIN email_digest today
        ON today.user_id = s.user_id AND today.day = ${day}::date
      WHERE s.email_digest_since IS NOT NULL
        AND (today.id IS NULL OR today.status = 'pending')
      ORDER BY last.found_until NULLS FIRST, s.user_id`;
  }

  /**
   * The saved email of an earlier try, or a new one. Gives `null` with no new vacancy. The email
   * is saved before the send, so a retry sends the same bytes (ED5).
   */
  private async prepare(
    { userId, email, after, digestId, message: saved }: DigestCustomer,
    { day, until }: DigestRun,
  ): Promise<ReadyDigest | null> {
    if (digestId && saved) return { id: digestId, message: saved };

    const { items, total } = await this.feed.listFoundBetween(
      userId,
      after,
      until,
      MAX_VACANCIES,
    );
    if (total === 0) return null;

    const id = randomUUID();
    const message: EmailMessage = {
      from: SENDER,
      to: email,
      replyTo: REPLY_TO,
      ...digestEmail({
        vacancies: items,
        total,
        appOrigin: this.appOrigin,
        digestId: id,
      }),
      // The button of Gmail and other services, RFC 8058 (openspec change 261226-1416, UN6).
      headers: {
        'List-Unsubscribe': `<${this.appOrigin}/api/unsubscribe?token=${id}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
      tags: { digest_id: id },
    };
    const { count } = await this.prisma.emailDigest.createMany({
      data: {
        id,
        userId,
        day: dateOf(day),
        foundUntil: until,
        message: message as unknown as Prisma.InputJsonObject,
      },
      // Another run made the digest of this day at the same time (ED2).
      skipDuplicates: true,
    });
    return count === 1 ? { id, message } : null;
  }

  /** Sends the email and saves the result. Gives the kind of the error, or `null`. */
  private async send({
    id,
    message,
  }: ReadyDigest): Promise<EmailErrorKind | null> {
    try {
      await this.sender.send(message, `email-digest/${id}`);
    } catch (error) {
      if (!(error instanceof EmailError)) throw error;
      // The message of an EmailError has no private data (SEC-10.6).
      this.logger.warn(`Digest ${id}: ${error.message}`);
      if (error.kind !== 'temporary') {
        await this.prisma.emailDigest.update({
          where: { id },
          data: {
            status: 'failed',
            errorKind: error.kind,
            message: Prisma.DbNull,
          },
        });
      }
      return error.kind;
    }
    await this.prisma.emailDigest.update({
      where: { id },
      data: { status: 'sent', sentAt: new Date(), message: Prisma.DbNull },
    });
    return null;
  }

  /** One alert for each day and kind. */
  private alert(
    day: string,
    reason: EmailErrorKind,
    level: AlertLevel,
  ): Promise<void> {
    return this.alerts.send({
      type: 'email.stopped',
      level,
      site: null,
      cycleId: null,
      runId: null,
      jobKey: `digest-${day}-${reason}`,
      details: { reason },
    });
  }
}
