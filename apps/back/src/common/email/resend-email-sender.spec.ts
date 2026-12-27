import { Logger } from '@nestjs/common';
import { createSafeFetch } from '../outbound/safe-fetch.js';
import type { Transport } from '../outbound/safe-fetch.js';
import {
  fakeLookup,
  fakeTransport,
  response,
} from '../outbound/test-utils.js';
import { EmailError } from './email-error.js';
import type { EmailMessage } from './email-sender.js';
import { ResendEmailSender } from './resend-email-sender.js';

// Unit tests of change 261226-1413. Names come from openspec/specs/email-sender/spec.md.

const API_KEY = 're_test_0123456789';
const KEY = 'email-digest/d1';
const message: EmailMessage = {
  from: 'Houndex <vacancies@digest.example.com>',
  to: 'anna@example.com',
  subject: '2 new vacancies on Houndex',
  html: '<p>Привіт</p>',
  text: 'Привіт',
  headers: { 'X-Test': '1' },
  tags: { digest_id: 'd1' },
};

let lines: string[];

beforeEach(() => {
  lines = [];
  for (const level of ['log', 'warn', 'error'] as const) {
    vi.spyOn(Logger.prototype, level).mockImplementation((text: unknown) => {
      lines.push(String(text));
    });
  }
});

afterEach(() => vi.restoreAllMocks());

/** The answer of Resend for an error, for example `429 daily_quota_exceeded`. */
function failure(status: number, name: string) {
  return response(status, JSON.stringify({ statusCode: status, name }));
}

function make(transport: Transport): ResendEmailSender {
  const { safeFetch } = createSafeFetch({
    hosts: [{ host: 'api.resend.com', maxConcurrent: 1, minIntervalMs: 0 }],
    lookup: fakeLookup(),
    transport,
  });
  return new ResendEmailSender(API_KEY, safeFetch);
}

/** The EmailError of a send with this transport. */
async function errorOf(transport: Transport): Promise<EmailError> {
  const error = await make(transport)
    .send(message, KEY)
    .then(
      () => {
        throw new Error('The send did not fail');
      },
      (e: unknown) => e,
    );
  expect(error).toBeInstanceOf(EmailError);
  return error as EmailError;
}

/** The kind of the error for each answer. */
function kindsOf(answers: [status: number, name: string][]): Promise<string[]> {
  return Promise.all(
    answers.map(
      async ([status, name]) =>
        (await errorOf(fakeTransport(failure(status, name)))).kind,
    ),
  );
}

describe('Email through Resend', () => {
  it('Message goes to Resend', async () => {
    const transport = fakeTransport(response(200, '{"id":"r1"}'));

    await make(transport).send(message, KEY);

    expect(transport).toHaveBeenCalledTimes(1);
    const request = transport.mock.calls[0]![0];
    expect(request.method).toBe('POST');
    expect(request.url.href).toBe('https://api.resend.com/emails');
    expect(request.headers).toEqual({
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': KEY,
      'User-Agent': 'houndex-mailer/1.0',
    });
    expect(JSON.parse(request.body ?? '')).toEqual({
      from: message.from,
      to: 'anna@example.com',
      subject: message.subject,
      html: message.html,
      text: 'Привіт',
      headers: { 'X-Test': '1' },
      tags: [{ name: 'digest_id', value: 'd1' }],
    });
  });

  it('Repeated send has the same bytes', async () => {
    const transport = fakeTransport();
    const sender = make(transport);

    await sender.send(message, KEY);
    await sender.send(JSON.parse(JSON.stringify(message)), KEY);

    const [first, second] = transport.mock.calls.map(([{ body }]) => body);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
  });

  it('Sender does not retry', async () => {
    const transport = fakeTransport(failure(500, 'application_error'));

    await expect(make(transport).send(message, KEY)).rejects.toThrow();

    expect(transport).toHaveBeenCalledTimes(1);
  });
});

describe('Kinds of email errors', () => {
  it('Temporary errors', async () => {
    const noConnection = vi.fn<Transport>(() =>
      Promise.reject(new Error('ECONNRESET')),
    );

    expect((await errorOf(noConnection)).kind).toBe('temporary');
    expect(
      await kindsOf([
        [500, 'application_error'],
        [503, 'service_unavailable'],
        [429, 'rate_limit_exceeded'],
        [409, 'concurrent_idempotent_requests'],
      ]),
    ).toEqual(['temporary', 'temporary', 'temporary', 'temporary']);
  });

  it('Used up limit', async () => {
    expect(
      await kindsOf([
        [429, 'daily_quota_exceeded'],
        [429, 'monthly_quota_exceeded'],
      ]),
    ).toEqual(['quota', 'quota']);
  });

  it('Refused account', async () => {
    expect(
      await kindsOf([
        [401, 'restricted_api_key'],
        [403, 'validation_error'],
      ]),
    ).toEqual(['refused', 'refused']);
  });

  it('Refused message', async () => {
    expect(
      await kindsOf([
        [422, 'missing_required_field'],
        [400, 'validation_error'],
        [409, 'invalid_idempotent_request'],
      ]),
    ).toEqual(['message', 'message', 'message']);
  });

  it('Error page with no JSON', async () => {
    const error = await errorOf(fakeTransport(response(429, '<html>')));

    expect(error.kind).toBe('temporary');
  });

  it('Error has no private data (SEC-10.6)', async () => {
    const error = await errorOf(
      fakeTransport(failure(422, 'Bad anna@example.com')),
    );

    expect(error.message).toContain('422');
    for (const secret of ['anna@example.com', API_KEY, 'Привіт']) {
      expect([error.message, ...lines].join('\n')).not.toContain(secret);
    }
  });
});
