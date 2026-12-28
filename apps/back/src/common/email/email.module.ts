import { Module } from '@nestjs/common';
import { parseEnv } from '../config/env.js';
import { safeFetch } from '../outbound/index.js';
import { EMAIL_SENDER } from './email-sender.js';
import type { EmailSender } from './email-sender.js';
import { LogEmailSender } from './log-email-sender.js';
import { ResendEmailSender } from './resend-email-sender.js';

/** Gives EMAIL_SENDER: Resend with an API key, else the log (openspec change 261226-1413, ES5). */
@Module({
  providers: [
    {
      provide: EMAIL_SENDER,
      useFactory: (): EmailSender => {
        const key = parseEnv().RESEND_API_KEY;
        return key
          ? new ResendEmailSender(key, safeFetch)
          : new LogEmailSender();
      },
    },
  ],
  exports: [EMAIL_SENDER],
})
export class EmailModule {}
