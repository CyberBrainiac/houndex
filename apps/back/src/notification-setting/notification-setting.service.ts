import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { NotificationSettings } from '@repo/shared';
import { PrismaService } from '../common/database/prisma.service.js';
import type { EmailStopReason } from '../generated/prisma/client.js';

/** The columns of `notification_setting` that the settings come from. */
interface SettingRow {
  emailDigestSince: Date | null;
  emailStopReason: EmailStopReason | null;
}

/** With no row, the digest is off: an email needs the consent of the customer (NS2). */
function toSettings(row: SettingRow | null): NotificationSettings {
  return {
    emailDigest: row !== null && row.emailDigestSince !== null,
    emailStopped: row !== null && row.emailStopReason !== null,
  };
}

/** The notification settings of the customers (openspec changes 261226-1414, NS1–NS4,
 * and 261226-1417, WH7). */
@Injectable()
export class NotificationSettingService {
  constructor(private readonly prisma: PrismaService) {}

  async read(userId: string): Promise<NotificationSettings> {
    const row = await this.prisma.notificationSetting.findUnique({
      where: { userId },
      select: { emailDigestSince: true, emailStopReason: true },
    });
    return toSettings(row);
  }

  /**
   * Saves the choice in one statement. A second "on" keeps the first time, so the next digest
   * misses no vacancy (NS3). An "on" deletes the reason of a stopped email (WH7). A session with no customer row gives no row, then 401 (NS4).
   */
  async update(
    userId: string,
    emailDigest: boolean,
  ): Promise<NotificationSettings> {
    const now = new Date();
    const since = emailDigest ? now : null;
    const [row] = await this.prisma.$queryRaw<SettingRow[]>`
      INSERT INTO notification_setting AS old
        (user_id, email_digest_since, updated_at)
      SELECT id, ${since}::timestamptz, ${now}::timestamptz
      FROM app_user WHERE id = ${userId}::uuid
      ON CONFLICT (user_id) DO UPDATE SET
        email_digest_since = CASE
          WHEN excluded.email_digest_since IS NULL THEN NULL
          ELSE coalesce(old.email_digest_since, excluded.email_digest_since)
        END,
        email_stop_reason = CASE
          WHEN excluded.email_digest_since IS NULL THEN old.email_stop_reason
        END,
        updated_at = excluded.updated_at
      RETURNING email_digest_since AS "emailDigestSince",
        email_stop_reason AS "emailStopReason"`;
    if (!row) throw new UnauthorizedException();
    return toSettings(row);
  }
}
