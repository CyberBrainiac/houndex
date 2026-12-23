import { Logger } from '@nestjs/common';
import type { AllowedHost } from '../common/outbound/index.js';
import { CurrencyRateReader } from './currency-rate-reader.js';
import type { CurrencyRateSource, UsdRates } from './currency-rate-source.js';

// Unit tests of change 261223-1521. Names come from
// openspec/changes/261223-1521-currency-rate-sources/specs/currency-rate/spec.md.

/** ALLOWED_HOSTS of the test: a test puts the hosts in it. */
const allowedHosts = vi.hoisted(() => [] as AllowedHost[]);

vi.mock('../common/outbound/allowed-hosts.js', () => ({
  ALLOWED_HOSTS: allowedHosts,
}));

const now = new Date('2026-12-23T07:00:00Z');
const good: UsdRates = {
  rateDate: new Date('2026-12-23T00:00:00Z'),
  rates: { UAH: 0.025, EUR: 1.1 },
};

/** A fake currency source: `read` is its fetchRates(). */
function source(id: string, read: () => Promise<UsdRates>) {
  return {
    id,
    host: { host: `${id}.example`, maxConcurrent: 1, minIntervalMs: 1000 },
    fetchRates: vi.fn(read),
  } satisfies CurrencyRateSource;
}

const gives = (rates: UsdRates) => async () => rates;
const fails = (message: string) => async (): Promise<UsdRates> => {
  throw new Error(message);
};

/** The reader with the sources `main` and `backup`, in this order. */
function readerOf(
  main: () => Promise<UsdRates>,
  backup: () => Promise<UsdRates>,
) {
  const sources = [source('main', main), source('backup', backup)] as const;
  return {
    reader: new CurrencyRateReader(sources, ['main', 'backup']),
    main: sources[0],
    backup: sources[1],
  };
}

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  allowedHosts.length = 0;
  vi.restoreAllMocks();
});

describe('Rates from the first good source', () => {
  it('Main source gives the rates', async () => {
    const { reader, backup } = readerOf(gives(good), gives(good));

    expect(await reader.read(now)).toEqual({ ...good, source: 'main' });
    expect(backup.fetchRates).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('Backup source after an error', async () => {
    const { reader } = readerOf(fails('no answer'), gives(good));

    expect(await reader.read(now)).toEqual({ ...good, source: 'backup' });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('main'));
  });

  it('Backup source after an old date', async () => {
    const old = { ...good, rateDate: new Date('2026-12-15T00:00:00Z') };
    const { reader } = readerOf(gives(old), gives(good));

    expect(await reader.read(now)).toEqual({ ...good, source: 'backup' });
  });

  it('Date of the next work day is good', async () => {
    const next = { ...good, rateDate: new Date('2026-12-28T00:00:00Z') };
    const { reader } = readerOf(gives(next), gives(good));

    expect(await reader.read(now)).toEqual({ ...next, source: 'main' });
  });

  it('Wrong rate is refused (SEC-08.5)', async () => {
    for (const UAH of [0, -1, Infinity]) {
      const wrong = { ...good, rates: { UAH, EUR: 1.1 } };
      const { reader } = readerOf(gives(wrong), gives(good));

      expect((await reader.read(now)).source).toBe('backup');
    }
  });

  it('All sources fail', async () => {
    const { reader } = readerOf(fails('first'), fails('second'));

    const error: unknown = await reader.read(now).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AggregateError);
    expect((error as AggregateError).errors).toEqual([
      new Error('first'),
      new Error('second'),
    ]);
  });
});

describe('Currency source check', () => {
  const main = source('main', gives(good));

  it('Missing source stops the start', () => {
    allowedHosts.push(main.host);

    expect(() =>
      new CurrencyRateReader([main], ['main', 'backup']).onModuleInit(),
    ).toThrow(/backup/);
    // Two sources with one ID are also an error.
    expect(() =>
      new CurrencyRateReader([main, main], ['main']).onModuleInit(),
    ).toThrow(/main/);
  });

  it('Host outside the allowlist stops the start (SEC-08.1)', () => {
    const reader = new CurrencyRateReader([main], ['main']);

    expect(() => reader.onModuleInit()).toThrow(/main/);
    // The host with other limits is not the same host.
    allowedHosts.push({ ...main.host, maxConcurrent: 5 });
    expect(() => reader.onModuleInit()).toThrow(/main/);
    allowedHosts.push(main.host);
    expect(() => reader.onModuleInit()).not.toThrow();
  });
});
