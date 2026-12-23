import { toUsdRates } from './nbu.source.js';
import type { BankRate } from './nbu.source.js';

// Unit test of change 261223-0915. Names come from
// openspec/changes/261223-0915-currency-rates/specs/currency-rate/spec.md.

/** The rates are examples. */
const usd: BankRate = { cc: 'USD', rate: 40, exchangedate: '23.12.2026' };
const eur: BankRate = { cc: 'EUR', rate: 44, exchangedate: '23.12.2026' };
const pln: BankRate = { cc: 'PLN', rate: 10, exchangedate: '23.12.2026' };

describe('Rates of the bank', () => {
  it('Bank rates become USD rates', () => {
    const result = toUsdRates([usd, eur, pln]);

    // toEqual() also refuses a PLN rate.
    expect(result).toEqual({
      rateDate: new Date('2026-12-23T00:00:00Z'),
      rates: { UAH: 0.025, EUR: 1.1 },
    });
  });

  it('Response with no dollar is refused (SEC-08.5)', () => {
    expect(() => toUsdRates([eur])).toThrow('no positive rate of USD');
    expect(() => toUsdRates([{ ...usd, rate: 0 }, eur])).toThrow(
      'no positive rate of USD',
    );
    expect(() => toUsdRates([usd])).toThrow('no positive rate of EUR');
  });

  it('Wrong date is refused (SEC-08.5)', () => {
    for (const exchangedate of ['31.02.2026', '2026-12-23']) {
      expect(() => toUsdRates([{ ...usd, exchangedate }, eur])).toThrow(
        'wrong date',
      );
    }
  });
});
