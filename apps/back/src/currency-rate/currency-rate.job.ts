import { Inject, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type { fetchJson } from '../common/outbound/index.js';
import type {
  JobHandler,
  JobQueueOptions,
} from '../common/queue/job-handler.js';
import { bankRatesSchema, NBU_RATES_URL, toUsdRates } from './nbu-rates.js';

export const CURRENCY_RATE_QUEUE = 'currency-rate';
/** 09:00 Kyiv time, before the first cycle of the day. */
export const CURRENCY_RATE_SCHEDULE = '0 9 * * *';
/** Three more tries, one each 10 minutes. */
export const CURRENCY_RATE_QUEUE_OPTIONS: JobQueueOptions = {
  retryLimit: 3,
  retryDelay: 600,
};

export type FetchJsonFn = typeof fetchJson;

/** fetchJson() for the job. A test gives a fake one. */
export const FETCH_JSON = Symbol('FETCH_JSON');

/**
 * Reads the rates of the bank each day (openspec change 261223-0915, CR3, CR4). A failed run
 * throws and changes no row: an old rate is better than no rate.
 */
@Injectable()
export class CurrencyRateJob implements JobHandler {
  readonly queue = CURRENCY_RATE_QUEUE;
  readonly queueOptions = CURRENCY_RATE_QUEUE_OPTIONS;
  readonly schedule = CURRENCY_RATE_SCHEDULE;
  private readonly logger = new Logger(CURRENCY_RATE_QUEUE);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(FETCH_JSON) private readonly fetchJson: FetchJsonFn,
  ) {}

  async handle(): Promise<void> {
    const bank = await this.fetchJson(NBU_RATES_URL, bankRatesSchema);
    const { rateDate, rates } = toUsdRates(bank);
    // Both rows or none: the two rates are of one date.
    await this.prisma.$transaction(
      Object.entries(rates).map(([currency, usdRate]) =>
        this.prisma.currencyRate.upsert({
          where: { currency },
          create: { currency, usdRate, rateDate },
          update: { usdRate, rateDate },
        }),
      ),
    );
    this.logger.log(
      `Currency rates of ${rateDate.toISOString().slice(0, 10)} saved`,
    );
  }
}
