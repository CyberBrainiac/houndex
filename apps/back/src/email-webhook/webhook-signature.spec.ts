import { verifyWebhookSignature } from './webhook-signature.js';
import type { WebhookHeaders } from './webhook-signature.js';

// Unit tests of change 261226-1417. Names come from
// openspec/specs/email-webhook/spec.md.

// The example of design.md §2. The secret is not real: the code makes it, so that no text looks
// like a secret.
const SECRET = `whsec_${Buffer.from('0123456789abcdef01234567').toString('base64')}`;
const TIME = 1_798_286_400;
const BODY = '{"type":"email.bounced"}';
const SIGNATURE = 'RI5do9b45+XWTD+fxL2/FKXikFXqlSj5E6Q69NTJ0TI=';
const HEADERS: WebhookHeaders = {
  id: 'msg_1',
  timestamp: String(TIME),
  signature: `v1,${SIGNATURE}`,
};

function verify({
  headers = {},
  body = BODY,
  seconds = TIME,
}: {
  headers?: Partial<WebhookHeaders>;
  body?: string;
  seconds?: number;
} = {}): boolean {
  return verifyWebhookSignature(
    SECRET,
    { ...HEADERS, ...headers },
    Buffer.from(body),
    new Date(seconds * 1000),
  );
}

describe('Signature of the webhook', () => {
  it('Correct signature is accepted', () => {
    expect(verify()).toBe(true);
  });

  it('Changed body is refused (SEC-07.5)', () => {
    expect(verify({ body: `${BODY} ` })).toBe(false);
  });

  it('Old message is refused', () => {
    expect(verify({ seconds: TIME + 300 })).toBe(true);
    expect(verify({ seconds: TIME + 301 })).toBe(false);
    expect(verify({ seconds: TIME - 301 })).toBe(false);
  });

  it('One of two signatures is enough', () => {
    const wrong = Buffer.alloc(32).toString('base64');

    expect(
      verify({ headers: { signature: `v1,${wrong} v1,${SIGNATURE}` } }),
    ).toBe(true);
  });

  it('Malformed headers are refused', () => {
    const malformed: Partial<WebhookHeaders>[] = [
      { id: undefined },
      { timestamp: 'abc' },
      { signature: 'v1,' },
      { signature: `v2,${SIGNATURE}` },
    ];

    expect(malformed.map((headers) => verify({ headers }))).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});
