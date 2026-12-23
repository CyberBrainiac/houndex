import { Body, Controller, HttpCode, Param, Put } from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator.js';
import type { SessionUser } from '../common/auth/session-user.js';
import { IdParamDto } from '../common/dto/id-param.dto.js';
import { SetVacancyStatusDto } from './dto/set-vacancy-status.dto.js';
import { UserVacancyService } from './user-vacancy.service.js';

/** The status of a vacancy for the session user (openspec change 261223-0916, VS5). */
@Controller('vacancies')
export class UserVacancyController {
  constructor(private readonly userVacancies: UserVacancyService) {}

  @Put(':id/status')
  @HttpCode(204)
  setStatus(
    @CurrentUser() user: SessionUser,
    @Param() { id }: IdParamDto,
    @Body() { status }: SetVacancyStatusDto,
  ): Promise<void> {
    return this.userVacancies.setStatus(user.id, id, status);
  }
}
