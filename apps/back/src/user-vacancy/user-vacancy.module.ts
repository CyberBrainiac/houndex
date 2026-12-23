import { Module } from '@nestjs/common';
import { UserVacancyController } from './user-vacancy.controller.js';
import { UserVacancyService } from './user-vacancy.service.js';

/** The statuses of the vacancies and their history (openspec change 261223-0916). */
@Module({
  controllers: [UserVacancyController],
  providers: [UserVacancyService],
})
export class UserVacancyModule {}
