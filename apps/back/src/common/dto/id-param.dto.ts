import { parseId } from '@repo/shared';
import { Transform } from 'class-transformer';
import { IsInt } from 'class-validator';

/** The route parameter `id`: a database ID from 1 to 2147483647 (openspec change 261223-0914). */
export class IdParamDto {
  @Transform(({ value }) => parseId(String(value)))
  @IsInt({ message: 'id must be a number from 1 to 2147483647' })
  id!: number;
}
