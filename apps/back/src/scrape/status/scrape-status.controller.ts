import { Controller, Get } from '@nestjs/common';
import type { ScrapeStatus } from '@repo/shared';
import { Roles } from '../../common/auth/roles.decorator.js';
import { ScrapeStatusService } from './scrape-status.service.js';

/** What each site scraper does now, for the admin (openspec change 261217-1357, ST1). */
@Controller('admin/scrape-status')
export class ScrapeStatusController {
  constructor(private readonly statusService: ScrapeStatusService) {}

  // An admin function: the role check is on the server (SEC-01.4). No input.
  @Roles('admin')
  @Get()
  status(): Promise<ScrapeStatus> {
    return this.statusService.status();
  }
}
