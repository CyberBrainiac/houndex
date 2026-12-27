import { Logger } from '@nestjs/common';
import type { EmailMessage, EmailSender } from './email-sender.js';

/**
 * Writes a log line and sends nothing: for development with no API key
 * (openspec change 261226-1413, ES5, ES6).
 */
export class LogEmailSender implements EmailSender {
  private readonly logger = new Logger('Email');

  send({ subject, text }: EmailMessage): Promise<void> {
    this.logger.log(
      `Not sent, RESEND_API_KEY has no value: "${subject}", ${text.length} characters`,
    );
    return Promise.resolve();
  }
}
