import { Inject, Injectable, Logger } from '@nestjs/common';
import type { OnModuleInit } from '@nestjs/common';
import { isAllowedHost } from '../common/outbound/index.js';
import type { CurrencyRateSource, UsdRates } from './currency-rate-source.js';

// The one place that knows the order of the currency sources (openspec change 261223-1521,
// CA3–CA5).

/** The token of the array of all currency sources (currency-rate.module.ts). */
export const CURRENCY_SOURCES = Symbol('CURRENCY_SOURCES');
/** The token of the source IDs of CURRENCY_RATE_SOURCES: the main source, then the backups. */
export const CURRENCY_SOURCE_ORDER = Symbol('CURRENCY_SOURCE_ORDER');

/** The most days between today and the date of good rates. */
const MAX_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The rates and the ID of the source that gave them. */
export interface SourcedRates extends UsdRates {
  readonly source: string;
}

@Injectable()
export class CurrencyRateReader implements OnModuleInit {
  private readonly logger = new Logger(CurrencyRateReader.name);

  constructor(
    @Inject(CURRENCY_SOURCES)
    private readonly sources: readonly CurrencyRateSource[],
    @Inject(CURRENCY_SOURCE_ORDER) private readonly order: readonly string[],
  ) {}

  /** Stops the start of the worker for a wrong source list or a host outside the allowlist. */
  onModuleInit(): void {
    for (const id of this.order) {
      if (!isAllowedHost(this.get(id).host)) {
        throw new Error(
          `The host of the currency source ${id} is not in ALLOWED_HOSTS with the same limits`,
        );
      }
    }
  }

  /**
   * Gives the rates of the first source with good rates. It never joins the rates of two
   * sources (CA8). Throws an AggregateError when all sources fail.
   */
  async read(now: Date): Promise<SourcedRates> {
    const errors: unknown[] = [];
    for (const id of this.order) {
      try {
        const rates = await this.get(id).fetchRates();
        checkRates(rates, now);
        return { ...rates, source: id };
      } catch (error) {
        errors.push(error);
        const reason = error instanceof Error ? error.message : 'unknown error';
        this.logger.warn(`The currency source ${id} failed: ${reason}`);
      }
    }
    throw new AggregateError(errors, 'No currency source gave good rates');
  }

  /** The one source with the ID. */
  private get(id: string): CurrencyRateSource {
    const [source, second] = this.sources.filter((s) => s.id === id);
    if (!source || second) {
      throw new Error(
        `The currency source ${id} needs one entry in CURRENCY_SOURCES`,
      );
    }
    return source;
  }
}

/** Throws for a wrong rate, or for a date too far from today: an API can stop its updates (CA4). */
function checkRates({ rates, rateDate }: UsdRates, now: Date): void {
  for (const [currency, rate] of Object.entries(rates)) {
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new Error(`Wrong rate of ${currency}`);
    }
  }
  const days = Math.abs(now.getTime() - rateDate.getTime()) / DAY_MS;
  // `!` also refuses NaN: the date can be invalid.
  if (!(days <= MAX_DAYS)) {
    throw new Error(`The date of the rates is more than ${MAX_DAYS} days away`);
  }
}
