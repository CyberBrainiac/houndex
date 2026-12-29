import { Logger } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import { AlertEmailJob } from './alerts/alert-email.job.js';
import { parseEnv } from './common/config/env.js';
import { EmailDigestJob } from './email-digest/email-digest.job.js';
import { WorkerModule, workerHandlers } from './worker.module.js';

// Unit tests of the changes 261226-1415 and 261229-1509. Names come from
// openspec/specs/email-digest/spec.md and openspec/specs/scrape-alerts/spec.md.

const base = { DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/db' };
const envWithNoKey = parseEnv(base);
const envWithKey = parseEnv({ ...base, RESEND_API_KEY: 're_test_0123456789' });

/** The schedule of the job class: an instance needs the module. */
function digestSchedule(): string {
  return Reflect.construct(EmailDigestJob, []).schedule;
}

/** The providers of all imported dynamic modules, also the handlers of the queue module. */
function providersOf({ imports = [] }: DynamicModule): unknown[] {
  return imports.flatMap((item) => ('providers' in item ? item.providers : []));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Digest job of the worker', () => {
  it('Worker with a key has the job', () => {
    vi.stubEnv('NODE_ENV', 'production');

    expect(workerHandlers(envWithKey)).toContain(EmailDigestJob);
    expect(digestSchedule()).toBe('0 19 * * *');
  });

  it('Production with no key has no job', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const log = vi.spyOn(Logger.prototype, 'log').mockReturnValue(undefined);

    const worker = WorkerModule.register(envWithNoKey);

    expect(providersOf(worker)).not.toContain(EmailDigestJob);
    const lines = log.mock.calls.filter(([line]) =>
      String(line).includes('RESEND_API_KEY'),
    );
    expect(lines).toHaveLength(1);
  });

  it('Development with no key has the job', () => {
    vi.stubEnv('NODE_ENV', 'development');

    expect(workerHandlers(envWithNoKey)).toContain(EmailDigestJob);
  });
});

describe('Alert email job of the worker', () => {
  it('Alert email job has its schedule', () => {
    vi.stubEnv('NODE_ENV', 'production');

    expect(workerHandlers(envWithKey)).toContain(AlertEmailJob);
    expect(Reflect.construct(AlertEmailJob, [])).toMatchObject({
      queue: 'alert-email',
      schedule: '*/5 * * * *',
      queueOptions: { retryLimit: 0 },
    });
  });

  it('No key turns the alert emails off', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const log = vi.spyOn(Logger.prototype, 'log').mockReturnValue(undefined);

    const worker = WorkerModule.register(envWithNoKey);

    expect(providersOf(worker)).not.toContain(AlertEmailJob);
    const lines = log.mock.calls.filter(([line]) =>
      String(line).includes('RESEND_API_KEY'),
    );
    expect(lines).toHaveLength(1);
    expect(lines[0][0]).toContain('alert emails');
  });
});
