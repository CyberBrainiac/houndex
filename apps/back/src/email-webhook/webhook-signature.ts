import { createHmac, timingSafeEqual } from 'node:crypto';

// The signature of a Resend webhook, the format of Svix (openspec change 261226-1417, WH2,
// design.md §2).

/** The headers `svix-id`, `svix-timestamp` and `svix-signature`. */
export interface WebhookHeaders {
  readonly id: string | undefined;
  /** Seconds since 1970. */
  readonly timestamp: string | undefined;
  /** One or more signatures, for example `v1,<base64> v1,<base64>`. */
  readonly signature: string | undefined;
}

const SECRET_PREFIX = 'whsec_';
/** An older message can be a copy that somebody sends again. */
const MAX_AGE_SECONDS = 5 * 60;

/** True when the owner of the secret signed exactly these bytes in the last 5 minutes. */
export function verifyWebhookSignature(
  secret: string,
  { id, timestamp, signature }: WebhookHeaders,
  rawBody: Buffer,
  now = new Date(),
): boolean {
  if (!id || !signature || !timestamp || !/^\d{1,12}$/.test(timestamp)) {
    return false;
  }
  const age = Math.abs(now.getTime() / 1000 - Number(timestamp));
  if (age > MAX_AGE_SECONDS) return false;

  const key = Buffer.from(secret.slice(SECRET_PREFIX.length), 'base64');
  const expected = createHmac('sha256', key)
    .update(`${id}.${timestamp}.`)
    .update(rawBody)
    .digest();
  return signature.split(' ').some((item) => {
    const [version, text = ''] = item.split(',', 2);
    const actual = Buffer.from(text, 'base64');
    // timingSafeEqual() needs the same length (SEC-07.5).
    return (
      version === 'v1' &&
      actual.length === expected.length &&
      timingSafeEqual(actual, expected)
    );
  });
}
