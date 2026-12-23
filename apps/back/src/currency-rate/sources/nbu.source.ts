import { z } from 'zod';
import type { fetchJson } from '../../common/outbound/index.js';
import type { CurrencyRateSource, UsdRates } from '../currency-rate-source.js';

// The rates of the National Bank of Ukraine (openspec change 261223-0915, CR3), as a currency
// source (openspec change 261223-1521, CA6).

/** The official rates of today: UAH for 1 unit of each currency. */
export const NBU_RATES_URL =
  'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchangenew?json';

/** The fields that the job reads from the response (SEC-08.5). */
export const bankRatesSchema = z.array(
  z.object({
    /** The currency, for example `USD`. */
    cc: z.string(),
    /** UAH for 1 unit of the currency. */
    rate: z.number(),
    /** `DD.MM.YYYY`. */
    exchangedate: z.string(),
  }),
);

export type BankRate = z.output<typeof bankRatesSchema>[number];

/** The item of the currency. A rate of 0 or less cannot be a divisor or a price. */
function positiveRate(bank: readonly BankRate[], currency: string): BankRate {
  const item = bank.find(({ cc }) => cc === currency);
  if (!item || item.rate <= 0) {
    throw new Error(`The bank gave no positive rate of ${currency}`);
  }
  return item;
}

/** `23.12.2026` to 2026-12-23. The ISO check also refuses a day such as 31 February. */
function parseBankDate(text: string): Date {
  const iso = z.iso.date().safeParse(text.split('.').toReversed().join('-'));
  // A text in the ISO form has no dot, so it is not the form of the bank.
  if (!iso.success || !text.includes('.')) {
    throw new Error('The bank gave a wrong date');
  }
  return new Date(iso.data);
}

/** Computes the USD rates from the UAH rates, or throws for a missing or wrong rate. */
export function toUsdRates(bank: readonly BankRate[]): UsdRates {
  const usd = positiveRate(bank, 'USD');
  const eur = positiveRate(bank, 'EUR');
  return {
    rateDate: parseBankDate(usd.exchangedate),
    rates: { UAH: 1 / usd.rate, EUR: eur.rate / usd.rate },
  };
}

/** The currency source `nbu`. */
export class NbuSource implements CurrencyRateSource {
  readonly id = 'nbu';
  readonly host = {
    host: 'bank.gov.ua',
    maxConcurrent: 1,
    minIntervalMs: 1000,
  };

  constructor(private readonly fetchJsonFn: typeof fetchJson) {}

  async fetchRates(): Promise<UsdRates> {
    return toUsdRates(await this.fetchJsonFn(NBU_RATES_URL, bankRatesSchema));
  }
}
