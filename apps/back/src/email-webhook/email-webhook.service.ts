import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../common/database/prisma.service.js';
import type { EmailStopReason } from '../generated/prisma/client.js';

/** The fields of a digest event that the app reads. Resend can add others at any time (WH4). */
const digestEvent = z.object({
  type: z.string(),
  data: z.object({
    // The tag of the digest email. Another type of email has no such tag (WH5).
    tags: z.object({ digest_id: z.uuid() }),
    bounce: z.object({ type: z.string() }).optional(),
  }),
});
type DigestEvent = z.infer<typeof digestEvent>;

/** The reason to send no more email to the address, or `null` (design.md §3). */
function stopReason({ type, data }: DigestEvent): EmailStopReason | null {
  switch (type) {
    case 'email.bounced':
      // With another type, for example a full mailbox, the next email can arrive.
      return data.bounce?.type === 'Permanent' ? 'bounced' : null;
    case 'email.complained':
      return 'complained';
    case 'email.suppressed':
      return 'suppressed';
    default:
      return null;
  }
}

/** The events of Resend for the digests (openspec change 261226-1417, WH4–WH6). */
@Injectable()
export class EmailWebhookService {
  private readonly logger = new Logger('EmailWebhook');

  constructor(private readonly prisma: PrismaService) {}

  /** Turns the digest off when the address cannot get emails. Another event changes nothing. */
  async handle(event: unknown): Promise<void> {
    const result = digestEvent.safeParse(event);
    if (!result.success) return;
    const reason = stopReason(result.data);
    if (!reason) return;

    const { type, data } = result.data;
    const { count } = await this.prisma.notificationSetting.updateMany({
      where: { user: { digests: { some: { id: data.tags.digest_id } } } },
      data: { emailDigestSince: null, emailStopReason: reason },
    });
    // No address in the log (SEC-10.6).
    if (count > 0) {
      this.logger.warn(`${type}: the digest of 1 customer is off (${reason})`);
    }
  }
}
