import { IsEnum } from 'class-validator';
import { UserVacancyStatus } from '../../generated/prisma/enums.js';

/** The body of PUT /vacancies/:id/status (openspec change 261223-0916, VS3, VS5). */
export class SetVacancyStatusDto {
  @IsEnum(UserVacancyStatus)
  status!: UserVacancyStatus;
}
