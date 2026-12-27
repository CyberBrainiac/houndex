import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { NotificationSettings } from '@repo/shared';
import { PrismaService } from '../common/database/prisma.service.js';

/** The columns of `notification_setting` that the settings come from. */
interface SettingRow {
  emailDigestSince: Date | null;
}

/** With no row, the digest is off: an email needs the consent of the customer (NS2). */
function toSettings(row: SettingRow | null): NotificationSettings {
  return { emailDigest: row !== null && row.emailDigestSince !== null };
}

/** The notification settings of the customers (openspec change 261226-1414, NS1–NS4). */
@Injectable()
export class NotificationSettingService {
  constructor(private readonly prisma: PrismaService) {}

  async read(userId: string): Promise<NotificationSettings> {
    const row = await this.prisma.notificationSetting.findUnique({
      where: { userId },
      select: { emailDigestSince: true },
    });
    return toSettings(row);
  }

  /**
   * Saves the choice in one statement. A second "on" keeps the first time, so the next digest
   * misses no vacancy (NS3). A session with no customer row gives no row, then 401 (NS4).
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
        updated_at = excluded.updated_at
      RETURNING email_digest_since AS "emailDigestSince"`;
    if (!row) throw new UnauthorizedException();
    return toSettings(row);
  }
}
