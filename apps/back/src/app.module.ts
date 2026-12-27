import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthGuard } from './common/auth/auth.guard.js';
import { DevAdminVerifier } from './common/auth/dev-admin-verifier.js';
import { RolesGuard } from './common/auth/roles.guard.js';
import {
  NoSessionVerifier,
  SESSION_VERIFIER,
} from './common/auth/session-verifier.js';
import type { SessionVerifier } from './common/auth/session-verifier.js';
import { parseEnv } from './common/config/env.js';
import { isDevelopment } from './common/environment.js';
import { backErrorHandlers } from './common/errors/error-handlers.js';
import { logError } from './common/errors/error-logger.js';
import { ERROR_HANDLERS, ERROR_LOGGER } from './common/errors/error.tokens.js';
import { CrossSiteGuard } from './common/csrf/cross-site.guard.js';
import { JsonBodyGuard } from './common/csrf/json-body.guard.js';
import { AppValidationPipe } from './common/pipes/app-validation.pipe.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { ResponseInterceptor } from './common/interceptors/response.interceptor.js';
import { PROCESS_NAME, ShutdownLog } from './common/lifecycle/shutdown-log.js';
import { DatabaseModule } from './common/database/database.module.js';
import { PrismaService } from './common/database/prisma.service.js';
import { EmailWebhookModule } from './email-webhook/email-webhook.module.js';
import { UnsubscribeModule } from './email-digest/unsubscribe/unsubscribe.module.js';
import { HealthModule } from './health/health.module.js';
import { NotificationSettingModule } from './notification-setting/notification-setting.module.js';
import { SiteFilterModule } from './site-filter/site-filter.module.js';
import { SiteQueryModule } from './site-query/site-query.module.js';
import { ManualCycleService } from './scrape/manual-cycle.service.js';
import { ScrapeCycleController } from './scrape/scrape-cycle.controller.js';
import { ScrapeRequestModule } from './scrape/scrape-request.module.js';
import { ScrapeStatusModule } from './scrape/status/scrape-status.module.js';
import { SearchProgressModule } from './search-progress/search-progress.module.js';
import { SearchRequestModule } from './search-request/search-request.module.js';
import { UserAccountModule } from './user-account/user-account.module.js';
import { UserVacancyModule } from './user-vacancy/user-vacancy.module.js';
import { VacancyFeedModule } from './vacancy-feed/vacancy-feed.module.js';

/**
 * No sign-in exists yet, so no request has a session. In development, DEV_ADMIN_TOKEN gives an
 * admin session (openspec changes 261223-1259, DA4; 261223-1514). The sign-in change replaces
 * this function.
 */
function createSessionVerifier(prisma: PrismaService): SessionVerifier {
  const token = parseEnv().DEV_ADMIN_TOKEN;
  return isDevelopment() && token
    ? new DevAdminVerifier(token, prisma)
    : new NoSessionVerifier();
}

@Module({
  imports: [
    // 100 requests in 60 seconds for each IP address (openspec change 261207-1135, HH4).
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
    // GET /health (openspec change 261208-1519, HR1).
    HealthModule,
    // PrismaService for all modules (openspec change 261217-1318).
    DatabaseModule,
    // The shared site queries (openspec change 261217-1324).
    SiteQueryModule,
    // The send-only queue and the query job of a new site query (openspec changes 261217-1325,
    // SR12; 261223-0914, SA12).
    ScrapeRequestModule,
    // GET /admin/scrape-status (openspec change 261217-1357, ST1).
    ScrapeStatusModule,
    // The filters of the sites and their versions (openspec change 261223-0912).
    SiteFilterModule,
    // GET /me and DELETE /me (openspec change 261223-0911).
    UserAccountModule,
    // /search-requests (openspec change 261223-0914).
    SearchRequestModule,
    // GET /search-progress (openspec change 261223-1516).
    SearchProgressModule,
    // PUT /vacancies/:id/status (openspec change 261223-0916).
    UserVacancyModule,
    // GET /vacancies, GET /vacancies/:id and GET /applications (openspec change 261223-0917).
    VacancyFeedModule,
    // GET and PUT /notification-settings (openspec change 261226-1414).
    NotificationSettingModule,
    // POST /email-digests/unsubscribe (openspec change 261226-1416).
    UnsubscribeModule,
    // POST /webhooks/resend (openspec change 261226-1417).
    EmailWebhookModule,
  ],
  // POST /admin/scrape-cycles (openspec change 261223-1300, MC1).
  controllers: [AppController, ScrapeCycleController],
  providers: [
    // The rate limit runs first (SEC-09.1) (openspec change 261207-1135, HH4).
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // The CSRF guards (SEC-01.11, SEC-01.12) (openspec change 261207-1138, CS4).
    { provide: APP_GUARD, useClass: CrossSiteGuard },
    { provide: APP_GUARD, useClass: JsonBodyGuard },
    // Deny by default (SEC-01.3) and the role check (SEC-01.4) (openspec change 261207-1137, AG3, AG4).
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    {
      provide: SESSION_VERIFIER,
      useFactory: createSessionVerifier,
      inject: [PrismaService],
    },
    AppService,
    // The global exception filter (openspec change 261126-1154, EF2).
    { provide: ERROR_HANDLERS, useValue: backErrorHandlers },
    { provide: ERROR_LOGGER, useValue: logError },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // Each body, query and route parameter is checked against its DTO (SEC-02.1, SEC-03.3)
    // (openspec change 261207-1136, IV1, IV7).
    { provide: APP_PIPE, useClass: AppValidationPipe },
    // The global response interceptor (openspec change 261126-1155, RI1).
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    // The log lines of a stop (openspec change 261208-1518, GS2), with the name of the process
    // (openspec change 261217-1319, JW10).
    { provide: PROCESS_NAME, useValue: 'Back' },
    ShutdownLog,
    // The manual start of a cycle (openspec change 261223-1300).
    ManualCycleService,
  ],
})
export class AppModule {}
