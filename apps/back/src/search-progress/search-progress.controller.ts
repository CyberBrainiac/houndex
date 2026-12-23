import { Controller, Get } from '@nestjs/common';
import type { SiteSearchProgress } from '@repo/shared';
import { CurrentUser } from '../common/auth/current-user.decorator.js';
import type { SessionUser } from '../common/auth/session-user.js';
import { SearchProgressService } from './search-progress.service.js';

/** The search progress of the session user (openspec change 261223-1516, PG1). */
@Controller('search-progress')
export class SearchProgressController {
  constructor(private readonly searchProgress: SearchProgressService) {}

  @Get()
  read(@CurrentUser() user: SessionUser): Promise<SiteSearchProgress[]> {
    return this.searchProgress.progress(user.id);
  }
}
