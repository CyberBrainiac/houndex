import { Module } from '@nestjs/common';
import { parseEnv } from '../common/config/env.js';
import { EmailModule } from '../common/email/email.module.js';
import { VacancyFeedModule } from '../vacancy-feed/vacancy-feed.module.js';
import { DIGEST_APP_ORIGIN } from './email-digest.job.js';

/** The providers that EmailDigestJob injects (openspec change 261226-1415). */
@Module({
  imports: [EmailModule, VacancyFeedModule],
  providers: [
    { provide: DIGEST_APP_ORIGIN, useFactory: () => parseEnv().CORS_ORIGIN },
  ],
  exports: [EmailModule, VacancyFeedModule, DIGEST_APP_ORIGIN],
})
export class EmailDigestModule {}
