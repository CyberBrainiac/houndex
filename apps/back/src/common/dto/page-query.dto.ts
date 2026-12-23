import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * The page fields of each list query: `take` 1–100 (default 20), `skip` 0–2147483647 (default 0).
 * A larger `skip` does not fit the parameter of the database (openspec change 261223-0917, VA5).
 * A list DTO extends it (SEC-09.2) (openspec change 261207-1136, IV2).
 */
export class PageQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  take: number = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  skip: number = 0;
}
