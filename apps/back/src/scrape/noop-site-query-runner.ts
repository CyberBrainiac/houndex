import { Injectable } from '@nestjs/common';
import { ZERO_TOTALS } from './site-query-runner.js';
import type { RunSession, SiteQueryRunner } from './site-query-runner.js';

/**
 * A runner that sends no request: each site query is done with zero totals. It holds the
 * place of the scrape engine (openspec change 261217-1325, SR8).
 */
@Injectable()
export class NoopSiteQueryRunner implements SiteQueryRunner {
  startRun(): RunSession {
    return { run: async () => ({ outcome: 'done', totals: ZERO_TOTALS }) };
  }
}
