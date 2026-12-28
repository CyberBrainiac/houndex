import { z } from 'zod';
import type { fetchJson } from '../../common/outbound/index.js';
import type { CurrencyRateSource, UsdRates } from '../currency-rate-source.js';

// The open API Frankfurter, the backup of the National Bank of Ukraine
// (openspec change 261223-1522, CF1, CF2). `providers=NBU` gives the official rates of the bank.

/** The rates of today: the amount of UAH and of EUR for 1 USD. */
export const FRANKFURTER_RATES_URL =
  'https://api.frankfurter.dev/v2/rates?base=USD&quotes=UAH,EUR&providers=NBU';

/** The fields that the source reads from the response (SEC-08.5). */
const frankfurterRatesSchema = z.array(
  z.object({
    /** `YYYY-MM-DD`. */
    date: z.iso.date(),
    base: z.literal('USD'),
    quote: z.string(),
    /** The amount of `quote` for 1 `base`. */
    rate: z.number().positive(),
  }),
);

type FrankfurterRate = z.output<typeof frankfurterRatesSchema>[number];

/** The item of the currency. The order of the items is not the order of the request. */
function rateOf(
  items: readonly FrankfurterRate[],
  currency: string,
): FrankfurterRate {
  const item = items.find(({ quote }) => quote === currency);
  if (!item) throw new Error(`Frankfurter gave no rate of ${currency}`);
  return item;
}

/** The currency source `frankfurter`. */
export class FrankfurterSource implements CurrencyRateSource {
  readonly id = 'frankfurter';
  readonly host = {
    host: 'api.frankfurter.dev',
    maxConcurrent: 1,
    minIntervalMs: 1000,
  };

  constructor(private readonly fetchJsonFn: typeof fetchJson) {}

  async fetchRates(): Promise<UsdRates> {
    const items = await this.fetchJsonFn(
      FRANKFURTER_RATES_URL,
      frankfurterRatesSchema,
    );
    const uah = rateOf(items, 'UAH');
    const eur = rateOf(items, 'EUR');
    // ISO dates sort as text. The older date makes the date check of the reader safe.
    const olderDate = uah.date < eur.date ? uah.date : eur.date;
    return {
      rateDate: new Date(olderDate),
      // The API gives UAH for 1 USD, and the table needs USD for 1 UAH.
      rates: { UAH: 1 / uah.rate, EUR: 1 / eur.rate },
    };
  }
}
