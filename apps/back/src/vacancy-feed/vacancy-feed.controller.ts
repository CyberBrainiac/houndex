import { Controller, Get, Param, Query } from '@nestjs/common';
import type { VacancyDetails, VacancyPage } from '@repo/shared';
import { CurrentUser } from '../common/auth/current-user.decorator.js';
import type { SessionUser } from '../common/auth/session-user.js';
import { IdParamDto } from '../common/dto/id-param.dto.js';
import { PageQueryDto } from '../common/dto/page-query.dto.js';
import { FeedQueryDto } from './dto/feed-query.dto.js';
import { VacancyFeedService } from './vacancy-feed.service.js';

/** The feed, one vacancy and the applications of the session user (openspec change 261223-0917). */
@Controller()
export class VacancyFeedController {
  constructor(private readonly feed: VacancyFeedService) {}

  @Get('vacancies')
  list(
    @CurrentUser() user: SessionUser,
    @Query() query: FeedQueryDto,
  ): Promise<VacancyPage> {
    return this.feed.list(user.id, query);
  }

  @Get('vacancies/:id')
  read(
    @CurrentUser() user: SessionUser,
    @Param() { id }: IdParamDto,
  ): Promise<VacancyDetails> {
    return this.feed.get(user.id, id);
  }

  @Get('applications')
  applications(
    @CurrentUser() user: SessionUser,
    @Query() page: PageQueryDto,
  ): Promise<VacancyPage> {
    return this.feed.applications(user.id, page);
  }
}
