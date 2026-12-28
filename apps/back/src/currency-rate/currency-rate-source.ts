import type { AllowedHost } from '../common/outbound/index.js';

// The contract of a currency source (openspec change 261223-1521, CA1, design.md §2).
// A new source adds one file in sources/, its ID in currency-source-ids.ts, its host in
// ALLOWED_HOSTS and its class in CURRENCY_SOURCES (currency-rate.module.ts).

/** The USD value of 1 UAH and of 1 EUR. */
export interface UsdRates {
  /** The date of the rates, at 00:00 UTC. */
  readonly rateDate: Date;
  readonly rates: Readonly<Record<'UAH' | 'EUR', number>>;
}

/** One API of currency rates. */
export interface CurrencyRateSource {
  /** The ID in CURRENCY_RATE_SOURCES, for example `nbu`. */
  readonly id: string;
  /** The host with its limits, the same as in ALLOWED_HOSTS. */
  readonly host: AllowedHost;
  /** Reads the rates of today, or throws. */
  fetchRates(): Promise<UsdRates>;
}
