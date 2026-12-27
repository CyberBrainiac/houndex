import { Module } from '@nestjs/common';
import { parseEnv } from '../common/config/env.js';
import {
  EmailWebhookController,
  WEBHOOK_SECRET,
} from './email-webhook.controller.js';
import { EmailWebhookService } from './email-webhook.service.js';

/** The events of the email service (openspec change 261226-1417). */
@Module({
  controllers: [EmailWebhookController],
  providers: [
    EmailWebhookService,
    {
      provide: WEBHOOK_SECRET,
      useFactory: () => parseEnv().RESEND_WEBHOOK_SECRET,
    },
  ],
})
export class EmailWebhookModule {}
