import { Controller, Get } from '@nestjs/common';
import { ErrorCodes } from '@repo/shared';
import { Public } from '../../common/auth/public.decorator.js';
import { CustomException } from '../../common/errors/custom.exception.js';
import { ScrapeHealthService } from './scrape-health.service.js';

/** The route of the check from outside the server (openspec change 261229-1510, SW1). */
@Controller('health/scrape')
export class ScrapeHealthController {
  constructor(private readonly health: ScrapeHealthService) {}

  // Public: GitHub has no session, and the answer has no site, no time and no error
  // (SEC-01.3, SEC-05.5).
  @Public()
  @Get()
  async check(): Promise<{ status: 'ok' }> {
    if (await this.health.dueCycleEnded()) return { status: 'ok' };
    throw new CustomException(
      ErrorCodes.SERVICE_UNAVAILABLE,
      'The last scheduled cycle did not finish',
    );
  }
}
