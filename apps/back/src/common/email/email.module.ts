import { Module } from '@nestjs/common';
import { parseEnv } from '../config/env.js';
import type { Env } from '../config/env.js';
import { isDevelopment } from '../environment.js';
import { safeFetch } from '../outbound/index.js';
import { EMAIL_SENDER } from './email-sender.js';
import type { EmailSender } from './email-sender.js';
import { LogEmailSender } from './log-email-sender.js';
import { ResendEmailSender } from './resend-email-sender.js';

/** The line that tells why the email jobs do not run. */
export const EMAIL_OFF_TEXT =
  'The email digest and the alert emails are off: RESEND_API_KEY has no value';

/**
 * Outside development, the email jobs need an API key. The log sender would mark a digest or an
 * alert as sent, and nobody would get it (openspec changes 261226-1415, ED10, and 261229-1509,
 * AE6).
 */
export function canSendEmail({
  RESEND_API_KEY,
}: Pick<Env, 'RESEND_API_KEY'>): boolean {
  return isDevelopment() || RESEND_API_KEY !== undefined;
}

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
