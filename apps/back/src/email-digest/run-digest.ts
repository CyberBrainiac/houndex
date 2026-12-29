import { Logger, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AlertsModule } from '../alerts/alerts.module.js';
import { parseEnv } from '../common/config/env.js';
import { loadEnvFile } from '../common/config/load-env-file.js';
import { DatabaseModule } from '../common/database/database.module.js';
import { canSendEmail, EMAIL_OFF_TEXT } from '../common/email/email.module.js';
import { EmailDigestJob } from './email-digest.job.js';
import { EmailDigestModule } from './email-digest.module.js';

// Runs the digest job one time now: `pnpm --filter back email:digest`
// (openspec change 261226-1415, ED11). It sends real emails when RESEND_API_KEY has a value.
// A second run of one day sends nothing to a customer who got the digest.

@Module({
  imports: [DatabaseModule, AlertsModule, EmailDigestModule],
  providers: [EmailDigestJob],
})
class RunDigestModule {}

try {
  loadEnvFile();
  if (!canSendEmail(parseEnv())) throw new Error(EMAIL_OFF_TEXT);
  const app = await NestFactory.createApplicationContext(RunDigestModule, {
    logger: ['log', 'warn', 'error'],
  });
  try {
    await app
      .get(EmailDigestJob)
      .handle({ signal: new AbortController().signal });
  } finally {
    await app.close();
  }
} catch (error) {
  // The message only: the stack is of no use here.
  Logger.error(
    error instanceof Error ? error.message : 'Unknown error',
    'EmailDigest',
  );
  process.exitCode = 1;
}
