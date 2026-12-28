import { Logger } from '@nestjs/common';
import { createSafeFetch } from '../../common/outbound/safe-fetch.js';
import {
  fakeLookup,
  fakeTransport,
  response,
} from '../../common/outbound/test-utils.js';
import { FrankfurterSource } from './frankfurter.source.js';

// Unit tests of change 261223-1522. Names come from
// openspec/changes/261223-1522-frankfurter-rates/specs/currency-rate/spec.md.
// The source runs with the real fetchJson() on a fake transport, so no request leaves the test.

/** The rates are examples. */
const eur = { date: '2026-12-23', base: 'USD', quote: 'EUR', rate: 0.8 };
const uah = { date: '2026-12-23', base: 'USD', quote: 'UAH', rate: 40 };

/** The source, when Frankfurter answers with the body. */
function sourceWith(body: unknown) {
  const transport = fakeTransport(response(200, JSON.stringify(body)));
  const { fetchJson } = createSafeFetch({
    hosts: [
      { host: 'api.frankfurter.dev', maxConcurrent: 1, minIntervalMs: 0 },
    ],
    lookup: fakeLookup(),
    transport,
  });
  return { source: new FrankfurterSource(fetchJson), transport };
}

beforeEach(() => {
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Rates of Frankfurter', () => {
  it('Frankfurter rates become USD rates', async () => {
    const { source, transport } = sourceWith([eur, uah]);

    expect(await source.fetchRates()).toEqual({
      rateDate: new Date('2026-12-23T00:00:00Z'),
      rates: { UAH: 0.025, EUR: 1.25 },
    });
    expect(transport.mock.calls.map(([sent]) => sent.url.href)).toEqual([
      'https://api.frankfurter.dev/v2/rates?base=USD&quotes=UAH,EUR&providers=NBU',
    ]);
  });

  it('Older date wins', async () => {
    const { source } = sourceWith([{ ...eur, date: '2026-12-22' }, uah]);

    expect((await source.fetchRates()).rateDate).toEqual(
      new Date('2026-12-22T00:00:00Z'),
    );
  });

  it('Missing currency is refused', async () => {
    const { source } = sourceWith([eur]);

    await expect(source.fetchRates()).rejects.toThrow('UAH');
  });

  it('Wrong Frankfurter response is refused (SEC-08.5)', async () => {
    const wrongFields = [
      { rate: 0 },
      { rate: '40' },
      { base: 'EUR' },
      { date: '23.12.2026' },
    ];
    for (const wrong of wrongFields) {
      const { source } = sourceWith([eur, { ...uah, ...wrong }]);

      await expect(source.fetchRates()).rejects.toMatchObject({
        reason: 'INVALID_RESPONSE',
      });
    }
  });
});
