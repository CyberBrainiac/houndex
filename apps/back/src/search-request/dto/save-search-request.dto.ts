import { collapseSpaces, SEARCH_REQUEST_LIMITS } from '@repo/shared';
import type { SearchSiteFilter } from '@repo/shared';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsPlainText } from '../../common/dto/plain-text.decorator.js';
import { SITE_IDS } from '../../site-query/site-query.types.js';
import type { SiteId } from '../../site-query/site-query.types.js';
import type { SearchRequestFields } from '../site-query-split.js';

// The body of POST and PUT /search-requests (openspec change 261223-0914, design.md §3).

const LIMITS = SEARCH_REQUEST_LIMITS;

/**
 * Trims each entry, collapses its spaces and removes a repeated entry, with no difference
 * between upper and lower case. A value that is not a text stays: the validator refuses it.
 */
function cleanEntries(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  const entries = new Map<unknown, unknown>();
  for (const item of value as unknown[]) {
    const isText = typeof item === 'string';
    const entry = isText ? collapseSpaces(item.trim()) : item;
    const key = typeof entry === 'string' ? entry.toLowerCase() : entry;
    if (!entries.has(key)) entries.set(key, entry);
  }
  return [...entries.values()];
}

/** One chosen filter. The service checks it against the catalog of the site. */
export class SearchSiteFilterDto implements SearchSiteFilter {
  @IsIn(SITE_IDS)
  site!: SiteId;

  @IsPlainText(1, 30)
  name!: string;

  @IsPlainText(1, 60)
  value!: string;
}

export class SaveSearchRequestDto implements SearchRequestFields {
  @Transform(({ value }) => cleanEntries(value))
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(LIMITS.keywords)
  @IsPlainText(1, LIMITS.entryLength, { each: true })
  keywords!: string[];

  @Transform(({ value }) => cleanEntries(value))
  @IsArray()
  @ArrayMaxSize(LIMITS.excludeWords)
  @IsPlainText(1, LIMITS.entryLength, { each: true })
  excludeWords!: string[];

  /** `null`: no minimum salary. */
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(LIMITS.minSalaryUsd)
  minSalaryUsd!: number | null;

  /** A missing field is an empty list (SA9). */
  @IsArray()
  @ArrayMaxSize(LIMITS.siteFilters)
  // A list in the list passes @ValidateNested() with no check of its items.
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => SearchSiteFilterDto)
  siteFilters: SearchSiteFilterDto[] = [];
}
