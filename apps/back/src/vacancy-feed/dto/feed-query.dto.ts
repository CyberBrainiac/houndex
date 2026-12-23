import { SEARCH_REQUEST_LIMITS, VACANCY_STATUSES } from '@repo/shared';
import type { VacancyStatus } from '@repo/shared';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { IsPlainText } from '../../common/dto/plain-text.decorator.js';
import { normalizeText } from '../../site-query/site-query.service.js';
import type { FeedFilters } from '../feed-sql.js';

/** The query of GET /vacancies (openspec change 261223-0917, VA4, design.md §2). */
export class FeedQueryDto extends PageQueryDto implements FeedFilters {
  @IsOptional()
  @IsIn(VACANCY_STATUSES)
  status?: VacancyStatus;

  /** USD for a month. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SEARCH_REQUEST_LIMITS.minSalaryUsd)
  minSalary?: number;

  /** In the form of `site_query.keyword`. */
  @IsOptional()
  @Transform(({ value }) => normalizeText(value))
  @IsPlainText(1, SEARCH_REQUEST_LIMITS.entryLength)
  keyword?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  searchRequestId?: number;
}
