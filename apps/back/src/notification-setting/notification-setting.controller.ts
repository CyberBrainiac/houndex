import { Body, Controller, Get, Put } from '@nestjs/common';
import type { NotificationSettings } from '@repo/shared';
import { CurrentUser } from '../common/auth/current-user.decorator.js';
import type { SessionUser } from '../common/auth/session-user.js';
import { UpdateNotificationSettingsDto } from './dto/update-notification-settings.dto.js';
import { NotificationSettingService } from './notification-setting.service.js';

/** The notification settings of the session user (openspec change 261226-1414, NS2). */
@Controller('notification-settings')
export class NotificationSettingController {
  constructor(private readonly settings: NotificationSettingService) {}

  @Get()
  read(@CurrentUser() user: SessionUser): Promise<NotificationSettings> {
    return this.settings.read(user.id);
  }

  @Put()
  update(
    @CurrentUser() user: SessionUser,
    @Body() { emailDigest }: UpdateNotificationSettingsDto,
  ): Promise<NotificationSettings> {
    return this.settings.update(user.id, emailDigest);
  }
}
