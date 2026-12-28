import type { NotificationSettings } from '@repo/shared';
import { IsBoolean } from 'class-validator';

/** The body of PUT /notification-settings (openspec change 261226-1414, NS2). */
export class UpdateNotificationSettingsDto implements Pick<
  NotificationSettings,
  'emailDigest'
> {
  @IsBoolean()
  emailDigest!: boolean;
}
