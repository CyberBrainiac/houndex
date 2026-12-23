import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsObject,
  IsOptional,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { IsPlainText } from '../../common/dto/plain-text.decorator.js';
import type { CatalogFilter, CatalogOption } from '../site-filter.types.js';

// The checks of the JSON of a site filter catalog (openspec change 261223-0912, design.md §4
// rules 1–5). The same classes check a body of POST and a row of the database (SF4).

const INT_MAX = 2_147_483_647;

export class CatalogOptionDto implements CatalogOption {
  @Matches(/^[a-z0-9][a-z0-9_.+-]{0,59}$/)
  value!: string;

  @IsPlainText(1, 60)
  label!: string;

  @IsPlainText(0, 100)
  siteValue!: string;

  @IsOptional()
  @IsBoolean()
  retired?: boolean;
}

export class CatalogFilterDto implements CatalogFilter {
  @Matches(/^[a-z][a-z0-9_]{0,29}$/)
  name!: string;

  @IsPlainText(1, 60)
  label!: string;

  @Matches(/^[A-Za-z][A-Za-z0-9_.-]{0,59}$/)
  param!: string;

  @IsBoolean()
  multiple!: boolean;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  // A list in the list passes @ValidateNested() with no check of its items.
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CatalogOptionDto)
  options!: CatalogOptionDto[];

  @IsOptional()
  @IsBoolean()
  retired?: boolean;
}

/** The filters of one version. */
export class CatalogFiltersDto {
  @IsArray()
  @ArrayMaxSize(30)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CatalogFilterDto)
  filters!: CatalogFilterDto[];
}

/** The body of `POST /admin/site-filters/:site`. */
export class CreateSiteFilterCatalogDto extends CatalogFiltersDto {
  /** The version that the admin edited, or 0 for the first one (SF8). */
  @IsInt()
  @Min(0)
  @Max(INT_MAX)
  baseVersion!: number;

  /** The reason of the change. */
  @IsOptional()
  @IsPlainText(1, 200)
  note?: string | null;
}
