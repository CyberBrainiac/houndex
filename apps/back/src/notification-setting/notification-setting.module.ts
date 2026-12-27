import { Module } from '@nestjs/common';
import { NotificationSettingController } from './notification-setting.controller.js';
import { NotificationSettingService } from './notification-setting.service.js';

/** The choices of the customers for the digest (openspec change 261226-1414). */
@Module({
  controllers: [NotificationSettingController],
  providers: [NotificationSettingService],
})
export class NotificationSettingModule {}
