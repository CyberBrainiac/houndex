import { Logger } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { createSafeFetch } from '../src/common/outbound/safe-fetch.js';
import {
  fakeLookup,
  fakeTransport,
  response,
} from '../src/common/outbound/test-utils.js';
import { CurrencyRateReader } from '../src/currency-rate/currency-rate-reader.js';
import { CurrencyRateJob } from '../src/currency-rate/currency-rate.job.js';
import { NbuSource } from '../src/currency-rate/sources/nbu.source.js';
import type { PostingDraft } from '../src/scrape/engine/posting-draft.js';
import { IngestService } from '../src/vacancy/ingest.service.js';
import { monthlySalaryUsdSql } from '../src/vacancy/salary-usd.js';
import { draftA } from '../src/vacancy/test-utils.js';
import { buildWorkerHandlers } from './helpers/worker-handlers.js';

// Database test of the changes 261223-0915, 261223-1521 and 261223-1523. Names come from
// openspec/specs/currency-rate/spec.md.
// The job runs with the real fetchJson() on a fake transport, so no request leaves the test.

const bank = [
  { cc: 'USD', rate: 40, exchangedate: '23.12.2026' },
  { cc: 'EUR', rate: 44, exchangedate: '23.12.2026' },
  { cc: 'PLN', rate: 10, exchangedate: '23.12.2026' },
];
const NOW = new Date('2026-12-23T07:00:00Z');
const OLD_DATE = new Date('2026-12-22T00:00:00Z');

let prisma: PrismaService;
let moduleRef: TestingModule | undefined;

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  // The rate check reads the date. Only Date is fake: the database needs the real timers.
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  await prisma.$executeRaw`TRUNCATE posting_match, vacancy_posting, vacancy, site_query RESTART IDENTITY CASCADE`;
  await setRates({ USD: 1, EUR: 1.1, UAH: 0.025 });
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
});

afterEach(async () => {
  await moduleRef?.close();
  moduleRef = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

afterAll(async () => {
  // The state after the migration: the other tests of the database can read the table.
  await setRates({ USD: 1 });
  await prisma.$disconnect();
});

/** Replaces all rows of `currency_rate`. */
async function setRates(
  rates: Record<string, number>,
  source: string | null = null,
): Promise<void> {
  await prisma.currencyRate.deleteMany();
  await prisma.currencyRate.createMany({
    data: Object.entries(rates).map(([currency, usdRate]) => ({
      currency,
      usdRate,
      rateDate: OLD_DATE,
      source: currency === 'USD' ? null : source,
    })),
  });
}

/** The rows of `currency_rate`: the rate, the day and the source of each currency. */
async function savedRates(): Promise<
  Record<string, [number, string, string | null]>
> {
  const rows = await prisma.currencyRate.findMany();
  return Object.fromEntries(
    rows.map((row) => [
      row.currency,
      [
        Number(row.usdRate),
        row.rateDate.toISOString().slice(0, 10),
        row.source,
      ],
    ]),
  );
}

/** The job with the reader and the order of the sources. */
function jobOf(
  reader: CurrencyRateReader,
  order: readonly string[] = ['nbu', 'frankfurter'],
): CurrencyRateJob {
  return new CurrencyRateJob(prisma, reader, order);
}

/** The job with a bank that gives the status and the body. */
function jobWith(status: number, body: string) {
  const transport = fakeTransport(response(status, body));
  const { fetchJson } = createSafeFetch({
    hosts: [{ host: 'bank.gov.ua', maxConcurrent: 1, minIntervalMs: 0 }],
    lookup: fakeLookup(),
    transport,
  });
  const reader = new CurrencyRateReader([new NbuSource(fetchJson)], ['nbu']);
  return { job: jobOf(reader), transport };
}

/** A reader with a fake read(). */
function readerWith(read: CurrencyRateReader['read']): CurrencyRateReader {
  const reader = new CurrencyRateReader([], []);
  vi.spyOn(reader, 'read').mockImplementation(read);
  return reader;
}

/** Saves a posting with each salary, and gives their monthly salaries in USD, in this order. */
async function monthlyUsd(
  salaries: PostingDraft['salary'][],
): Promise<(number | null)[]> {
  await new IngestService(prisma).save(
    'dou',
    null,
    salaries.map((salary, i) =>
      draftA({ externalId: `p${i}`, title: `Vacancy ${i}`, salary }),
    ),
  );
  const rows = await prisma.$queryRaw<{ usd: unknown }[]>`
    SELECT ${monthlySalaryUsdSql()} AS usd
    FROM vacancy_posting
    LEFT JOIN currency_rate ON currency = salary_currency
    ORDER BY external_id`;
  return rows.map(({ usd }) => (usd === null ? null : Number(usd)));
}

describe('Daily rates', () => {
  it('Job writes the rates', async () => {
    await setRates({ USD: 1 });
    const { job, transport } = jobWith(200, JSON.stringify(bank));

    await job.handle();

    expect(await savedRates()).toEqual({
      USD: [1, '2026-12-22', null],
      UAH: [0.025, '2026-12-23', 'nbu'],
      EUR: [1.1, '2026-12-23', 'nbu'],
    });
    expect(transport.mock.calls.map(([sent]) => sent.url.href)).toEqual([
      'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchangenew?json',
    ]);
  });

  it('Backup rates replace the main rates', async () => {
    await setRates({ USD: 1, EUR: 1.1, UAH: 0.025 }, 'nbu');
    const reader = readerWith(async () => ({
      rateDate: new Date('2026-12-23T00:00:00Z'),
      rates: { UAH: 0.02, EUR: 1.2 },
      source: 'backup',
    }));

    await jobOf(reader).handle();

    expect(await savedRates()).toEqual({
      USD: [1, '2026-12-22', null],
      UAH: [0.02, '2026-12-23', 'backup'],
      EUR: [1.2, '2026-12-23', 'backup'],
    });
  });

  it('Job gives the read error to the queue', async () => {
    const error = new AggregateError([new Error('no answer')]);
    const reader = readerWith(async () => {
      throw error;
    });

    await expect(jobOf(reader).handle()).rejects.toBe(error);
  });

  it('Failed read keeps the old rates', async () => {
    const before = await prisma.currencyRate.findMany();
    const { job } = jobWith(500, '<h1>Internal Server Error</h1>');

    await expect(job.handle()).rejects.toMatchObject({
      errors: [{ reason: 'INVALID_RESPONSE' }],
    });

    expect(before).toHaveLength(3);
    expect(await prisma.currencyRate.findMany()).toEqual(before);
  });

  it('Rate job has its schedule', async () => {
    const built = await buildWorkerHandlers();
    moduleRef = built.moduleRef;

    const handler = built.handlers.find((h) => h.queue === 'currency-rate');

    expect(handler?.schedule).toBe('0 9 * * *');
    expect(handler?.queueOptions).toEqual({ retryLimit: 3, retryDelay: 600 });
  });
});

describe('Rates at the worker start', () => {
  const updatedAt = new Date('2026-12-23T07:00:00Z');

  beforeEach(async () => {
    vi.setSystemTime(new Date('2026-12-23T12:00:00Z'));
    await setRates({ USD: 1, EUR: 1.1, UAH: 0.025 }, 'nbu');
    // An old row of USD never needs a run.
    await prisma.currencyRate.update({
      where: { currency: 'USD' },
      data: { updatedAt: new Date('2026-01-01T00:00:00Z') },
    });
    await prisma.currencyRate.updateMany({
      where: { currency: { not: 'USD' } },
      data: { updatedAt },
    });
  });

  /** needsRunAtStart() with the order of the sources. */
  function needsRun(order?: readonly string[]): Promise<boolean> {
    return jobOf(new CurrencyRateReader([], []), order).needsRunAtStart();
  }

  it('Fresh rates need no run', async () => {
    expect(await needsRun()).toBe(false);
  });

  it('Missing rate needs a run', async () => {
    await prisma.currencyRate.delete({ where: { currency: 'EUR' } });

    expect(await needsRun()).toBe(true);
  });

  it('New main source needs a run', async () => {
    expect(await needsRun(['frankfurter', 'nbu'])).toBe(true);
  });

  it('Rate with no source needs a run', async () => {
    await prisma.currencyRate.update({
      where: { currency: 'UAH' },
      data: { source: null, updatedAt },
    });

    expect(await needsRun()).toBe(true);
  });

  it('Old rate needs a run', async () => {
    await prisma.currencyRate.update({
      where: { currency: 'UAH' },
      data: { updatedAt: new Date('2026-12-22T11:59:00Z') },
    });

    expect(await needsRun()).toBe(true);
  });
});

describe('Monthly salary in USD', () => {
  it('Salaries of each period', async () => {
    const values = await monthlyUsd([
      { min: 1000, max: 2000, currency: 'EUR', period: 'month' },
      { min: 24_000, max: null, currency: 'USD', period: 'year' },
      { min: null, max: 20, currency: 'USD', period: 'hour' },
      null,
    ]);

    expect(values).toEqual([2200, 2000, 3200, null]);
  });

  it('Currency with no rate', async () => {
    await setRates({ USD: 1 });

    const values = await monthlyUsd([
      { min: 40_000, max: null, currency: 'UAH', period: 'month' },
    ]);

    expect(values).toEqual([null]);
  });

  it('Largest salary for an hour', async () => {
    const values = await monthlyUsd([
      { min: null, max: 2_147_483_647, currency: 'USD', period: 'hour' },
    ]);

    expect(values).toEqual([343_597_383_520]);
  });
});
