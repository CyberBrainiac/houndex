// The contract of the mailer (openspec change 261226-1413, ES1). The sender knows no digest and
// no table: each type of email can use it.

/** One finished email. */
export interface EmailMessage {
  /** For example `Houndex <vacancies@digest.houndex.online>`. */
  readonly from: string;
  readonly to: string;
  readonly replyTo?: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly headers?: Readonly<Record<string, string>>;
  /** Names and values: ASCII letters, digits, `_` and `-`. */
  readonly tags?: Readonly<Record<string, string>>;
}

export interface EmailSender {
  /**
   * Resolves when the email service accepted the email. Rejects with an `EmailError`. A repeated
   * send with the same key and the same message gives one email.
   */
  send(message: EmailMessage, idempotencyKey: string): Promise<void>;
}

export const EMAIL_SENDER = Symbol('EMAIL_SENDER');
