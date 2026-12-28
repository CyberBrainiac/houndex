import { Module } from '@nestjs/common';
import { parseEnv } from '../common/config/env.js';
import type { Env } from '../common/config/env.js';
import { EmailModule } from '../common/email/email.module.js';
import { isDevelopment } from '../common/environment.js';
import { VacancyFeedModule } from '../vacancy-feed/vacancy-feed.module.js';
import { DIGEST_APP_ORIGIN } from './email-digest.job.js';

/** The line that tells why the job does not run. */
export const DIGEST_OFF_TEXT =
  'The email digest is off: RESEND_API_KEY has no value';

/**
 * Outside development, the digest needs an API key: the log sender would give the status `sent`
 * to a digest that nobody got, and the customer would lose the vacancies
 * (openspec change 261226-1415, ED10).
 */
export function canSendDigest({
  RESEND_API_KEY,
}: Pick<Env, 'RESEND_API_KEY'>): boolean {
  return isDevelopment() || RESEND_API_KEY !== undefined;
}

/** The providers that EmailDigestJob injects (openspec change 261226-1415). */
@Module({
  imports: [EmailModule, VacancyFeedModule],
  providers: [
    { provide: DIGEST_APP_ORIGIN, useFactory: () => parseEnv().CORS_ORIGIN },
  ],
  exports: [EmailModule, VacancyFeedModule, DIGEST_APP_ORIGIN],
})
export class EmailDigestModule {}
