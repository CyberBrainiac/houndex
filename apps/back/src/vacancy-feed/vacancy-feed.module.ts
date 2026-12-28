import { Module } from '@nestjs/common';
import { VacancyFeedController } from './vacancy-feed.controller.js';
import { VacancyFeedService } from './vacancy-feed.service.js';

/** The feed of a customer (openspec change 261223-0917). The digest uses the service (261226-1415). */
@Module({
  controllers: [VacancyFeedController],
  providers: [VacancyFeedService],
  exports: [VacancyFeedService],
})
export class VacancyFeedModule {}
