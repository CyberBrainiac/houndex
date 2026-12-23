import { Logger } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { createSafeFetch } from '../src/common/outbound/safe-fetch.js';
import {
  fakeLookup,
  fakeTransport,
  response,
} from '../src/common/outbound/test-utils.js';
import { CurrencyRateJob } from '../src/currency-rate/currency-rate.job.js';
import type { PostingDraft } from '../src/scrape/engine/posting-draft.js';
import { IngestService } from '../src/vacancy/ingest.service.js';
import { monthlySalaryUsdSql } from '../src/vacancy/salary-usd.js';
import { draftA } from '../src/vacancy/test-utils.js';
import { buildWorkerHandlers } from './helpers/worker-handlers.js';

// Database test of change 261223-0915. Names come from
// openspec/changes/261223-0915-currency-rates/specs/currency-rate/spec.md.
// The job runs with the real fetchJson() on a fake transport, so no request leaves the test.

const bank = [
  { cc: 'USD', rate: 40, exchangedate: '23.12.2026' },
  { cc: 'EUR', rate: 44, exchangedate: '23.12.2026' },
  { cc: 'PLN', rate: 10, exchangedate: '23.12.2026' },
];
const OLD_DATE = new Date('2026-12-22T00:00:00Z');

let prisma: PrismaService;
let moduleRef: TestingModule | undefined;

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE posting_match, vacancy_posting, vacancy, site_query RESTART IDENTITY CASCADE`;
  await setRates({ USD: 1, EUR: 1.1, UAH: 0.025 });
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
});

afterEach(async () => {
  await moduleRef?.close();
  moduleRef = undefined;
  vi.restoreAllMocks();
});

afterAll(async () => {
  // The state after the migration: the other tests of the database can read the table.
  await setRates({ USD: 1 });
  await prisma.$disconnect();
});

/** Replaces all rows of `currency_rate`. */
async function setRates(rates: Record<string, number>): Promise<void> {
  await prisma.currencyRate.deleteMany();
  await prisma.currencyRate.createMany({
    data: Object.entries(rates).map(([currency, usdRate]) => ({
      currency,
      usdRate,
      rateDate: OLD_DATE,
    })),
  });
}

/** The rows of `currency_rate`: the rate and the day of each currency. */
async function savedRates(): Promise<Record<string, [number, string]>> {
  const rows = await prisma.currencyRate.findMany();
  return Object.fromEntries(
    rows.map((row) => [
      row.currency,
      [Number(row.usdRate), row.rateDate.toISOString().slice(0, 10)],
    ]),
  );
}

/** The job with a bank that gives the status and the body. */
function jobWith(status: number, body: string) {
  const transport = fakeTransport(response(status, body));
  const { fetchJson } = createSafeFetch({
    hosts: [{ host: 'bank.gov.ua', maxConcurrent: 1, minIntervalMs: 0 }],
    lookup: fakeLookup(),
    transport,
  });
  return { job: new CurrencyRateJob(prisma, fetchJson), transport };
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
      USD: [1, '2026-12-22'],
      UAH: [0.025, '2026-12-23'],
      EUR: [1.1, '2026-12-23'],
    });
    expect(transport.mock.calls.map(([sent]) => sent.url.href)).toEqual([
      'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchangenew?json',
    ]);
  });

  it('Failed read keeps the old rates', async () => {
    const before = await prisma.currencyRate.findMany();
    const { job } = jobWith(500, '<h1>Internal Server Error</h1>');

    await expect(job.handle()).rejects.toMatchObject({
      reason: 'INVALID_RESPONSE',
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
