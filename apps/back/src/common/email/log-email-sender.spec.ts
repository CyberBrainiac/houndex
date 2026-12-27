import { Logger } from '@nestjs/common';
import type { EmailSender } from './email-sender.js';
import { LogEmailSender } from './log-email-sender.js';

// Unit tests of change 261226-1413. Names come from openspec/specs/email-sender/spec.md.

afterEach(() => vi.restoreAllMocks());

describe('Email in the log', () => {
  it('Log line in place of an email (SEC-10.6)', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);

    const sender: EmailSender = new LogEmailSender();
    await sender.send(
      {
        from: 'Houndex <vacancies@digest.example.com>',
        to: 'anna@example.com',
        subject: '2 new vacancies on Houndex',
        html: '<p>Привіт</p>',
        text: 'Привіт',
      },
      'email-digest/d1',
    );

    expect(log).toHaveBeenCalledTimes(1);
    const line = String(log.mock.calls[0]![0]);
    expect(line).toContain('2 new vacancies on Houndex');
    expect(line).not.toContain('anna@example.com');
    expect(line).not.toContain('Привіт');
  });
});
