import { Module } from '@nestjs/common';
import { parseEnv } from '../common/config/env.js';
import { fetchJson } from '../common/outbound/index.js';
import {
  CURRENCY_SOURCE_ORDER,
  CURRENCY_SOURCES,
  CurrencyRateReader,
} from './currency-rate-reader.js';
import type { CurrencyRateSource } from './currency-rate-source.js';
import { FrankfurterSource } from './sources/frankfurter.source.js';
import { NbuSource } from './sources/nbu.source.js';

/** All currency sources. CURRENCY_RATE_SOURCES gives the used ones and their order. */
const currencySources: CurrencyRateSource[] = [
  new NbuSource(fetchJson),
  new FrankfurterSource(fetchJson),
];

/**
 * The providers that CurrencyRateJob injects in the worker (openspec changes 261223-1521, CA3,
 * and 261223-1523, CW3).
 */
@Module({
  providers: [
    { provide: CURRENCY_SOURCES, useValue: currencySources },
    {
      provide: CURRENCY_SOURCE_ORDER,
      useFactory: () => parseEnv().CURRENCY_RATE_SOURCES,
    },
    CurrencyRateReader,
  ],
  exports: [CurrencyRateReader, CURRENCY_SOURCE_ORDER],
})
export class CurrencyRateModule {}
