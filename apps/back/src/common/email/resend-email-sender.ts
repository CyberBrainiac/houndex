import { z } from 'zod';
import type { safeFetch, SafeResponse } from '../outbound/index.js';
import { EmailError } from './email-error.js';
import type { EmailErrorKind } from './email-error.js';
import type { EmailMessage, EmailSender } from './email-sender.js';

const RESEND_URL = 'https://api.resend.com/emails';
const TIMEOUT_MS = 30_000;
/** Resend refuses a request with no User-Agent (ES3). */
const USER_AGENT = 'houndex-mailer/1.0';

/** The name of the error is outside data: only a plain name goes to the log (ES6). */
const errorSchema = z.object({ name: z.string().regex(/^[a-z_]{1,50}$/) });

/**
 * The body of the request. The order of the fields is fixed: Resend compares the bytes of a
 * repeated request (ES2). JSON.stringify() leaves out the fields with no value.
 */
function toBody(message: EmailMessage): string {
  return JSON.stringify({
    from: message.from,
    to: message.to,
    reply_to: message.replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
    headers: message.headers,
    tags:
      message.tags &&
      Object.entries(message.tags).map(([name, value]) => ({ name, value })),
  });
}

/** The name of the error of Resend, for example `rate_limit_exceeded`. */
function errorName({ body }: SafeResponse): string {
  try {
    return errorSchema.parse(JSON.parse(body.toString('utf8'))).name;
  } catch {
    return 'unknown';
  }
}

/** The table of design.md §3 (ES4). */
function errorKind(status: number, name: string): EmailErrorKind {
  if (status >= 500) return 'temporary';
  if (status === 429) {
    return name === 'daily_quota_exceeded' || name === 'monthly_quota_exceeded'
      ? 'quota'
      : 'temporary';
  }
  if (status === 401 || status === 403) return 'refused';
  if (status === 409 && name !== 'invalid_idempotent_request') {
    return 'temporary';
  }
  return 'message';
}

/** Sends the emails with the API of Resend (openspec change 261226-1413, ES2–ES7). */
export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly fetch: typeof safeFetch,
  ) {}

  async send(message: EmailMessage, idempotencyKey: string): Promise<void> {
    const response = await this.fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
        'User-Agent': USER_AGENT,
      },
      body: toBody(message),
      timeoutMs: TIMEOUT_MS,
    }).catch((error: unknown) => {
      throw new EmailError('temporary', 'no response', error);
    });
    // Resend accepted the email. No code needs its ID (ES7).
    if (response.status >= 200 && response.status < 300) return;
    const name = errorName(response);
    throw new EmailError(
      errorKind(response.status, name),
      `${response.status} ${name}`,
    );
  }
}
