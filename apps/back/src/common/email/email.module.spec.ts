import { Test } from '@nestjs/testing';
import { EMAIL_SENDER } from './email-sender.js';
import { EmailModule } from './email.module.js';
import { LogEmailSender } from './log-email-sender.js';
import { ResendEmailSender } from './resend-email-sender.js';

// Unit tests of change 261226-1413. Names come from openspec/specs/email-sender/spec.md.

afterEach(() => vi.unstubAllEnvs());

async function senderOf(key: string | undefined): Promise<unknown> {
  vi.stubEnv('RESEND_API_KEY', key);
  const moduleRef = await Test.createTestingModule({
    imports: [EmailModule],
  }).compile();
  return moduleRef.get<unknown>(EMAIL_SENDER);
}

describe('Choice of the email sender', () => {
  it('Key turns on Resend', async () => {
    expect(await senderOf('re_test_0123456789')).toBeInstanceOf(
      ResendEmailSender,
    );
  });

  it('No key gives the log', async () => {
    expect(await senderOf(undefined)).toBeInstanceOf(LogEmailSender);
  });
});
