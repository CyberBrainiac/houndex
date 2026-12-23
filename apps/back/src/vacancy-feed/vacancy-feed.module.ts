import { Module } from '@nestjs/common';
import { VacancyFeedController } from './vacancy-feed.controller.js';
import { VacancyFeedService } from './vacancy-feed.service.js';

/** The feed of a customer (openspec change 261223-0917). */
@Module({
  controllers: [VacancyFeedController],
  providers: [VacancyFeedService],
})
export class VacancyFeedModule {}
