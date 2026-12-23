import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Roles } from '../common/auth/roles.decorator.js';
import { ManualCycleService } from './manual-cycle.service.js';
import type { StartedCycle } from './manual-cycle.service.js';

/** The manual start of a scrape cycle, for the admin (openspec change 261223-1300, MC1). */
@Controller('admin/scrape-cycles')
export class ScrapeCycleController {
  constructor(private readonly manualCycle: ManualCycleService) {}

  // An admin function: the role check is on the server (SEC-01.4). No input.
  // 202: the worker runs the cycle after the response (MC2).
  @Roles('admin')
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  start(): Promise<StartedCycle> {
    return this.manualCycle.start();
  }
}
