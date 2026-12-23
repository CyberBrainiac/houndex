import { Module } from '@nestjs/common';
import { fetchJson } from '../common/outbound/index.js';
import { FETCH_JSON } from './currency-rate.job.js';

/** The provider that CurrencyRateJob injects in the worker (openspec change 261223-0915, CR4). */
@Module({
  providers: [{ provide: FETCH_JSON, useValue: fetchJson }],
  exports: [FETCH_JSON],
})
export class CurrencyRateModule {}
