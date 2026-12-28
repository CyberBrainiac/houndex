import { Module } from '@nestjs/common';
import { IngestService } from './ingest.service.js';

/** The vacancies of the sites: the ingest of the scrape engine (openspec change 261217-1337). */
@Module({
  providers: [IngestService],
  exports: [IngestService],
})
export class VacancyModule {}
