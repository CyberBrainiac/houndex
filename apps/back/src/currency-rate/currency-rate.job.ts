import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type {
  JobHandler,
  JobQueueOptions,
} from '../common/queue/job-handler.js';
import { CurrencyRateReader } from './currency-rate-reader.js';

export const CURRENCY_RATE_QUEUE = 'currency-rate';
/** 09:00 Kyiv time, before the first cycle of the day. */
export const CURRENCY_RATE_SCHEDULE = '0 9 * * *';
/** Three more tries, one each 10 minutes. */
export const CURRENCY_RATE_QUEUE_OPTIONS: JobQueueOptions = {
  retryLimit: 3,
  retryDelay: 600,
};

/**
 * Saves the rates of the first good currency source each day (openspec changes 261223-0915, CR4,
 * and 261223-1521, CA6). A failed run throws and changes no row: an old rate is better than no
 * rate.
 */
@Injectable()
export class CurrencyRateJob implements JobHandler {
  readonly queue = CURRENCY_RATE_QUEUE;
  readonly queueOptions = CURRENCY_RATE_QUEUE_OPTIONS;
  readonly schedule = CURRENCY_RATE_SCHEDULE;
  private readonly logger = new Logger(CURRENCY_RATE_QUEUE);

  constructor(
    private readonly prisma: PrismaService,
    private readonly reader: CurrencyRateReader,
  ) {}

  async handle(): Promise<void> {
    const { rateDate, rates, source } = await this.reader.read(new Date());
    // Both rows or none: the two rates are of one source and one date.
    await this.prisma.$transaction(
      Object.entries(rates).map(([currency, usdRate]) =>
        this.prisma.currencyRate.upsert({
          where: { currency },
          create: { currency, usdRate, rateDate, source },
          update: { usdRate, rateDate, source },
        }),
      ),
    );
    this.logger.log(
      `Currency rates of ${rateDate.toISOString().slice(0, 10)} from ${source} saved`,
    );
  }
}
