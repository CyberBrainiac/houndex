import type { INestApplication, NestApplicationOptions } from '@nestjs/common';
import helmet from 'helmet';
import { parseEnv } from './common/config/env.js';
import { requestId } from './common/request-id/request-id.middleware.js';

/**
 * The options that main.ts and the tests create the app with. `rawBody` keeps the bytes of the
 * body for the signature of a webhook (openspec change 261226-1417, WH3).
 */
export const APP_OPTIONS = {
  rawBody: true,
} as const satisfies NestApplicationOptions;

/**
 * The app setup that only main.ts can do (SEC-00.6). main.ts and the e2e tests call it
 * (openspec change 261201-1412, AC10).
 */
export function configureApp(app: INestApplication): void {
  const env = parseEnv();
  // The client IP address of the rate limit: X-Forwarded-For only through the trusted proxies
  // (SEC-09.8) (openspec change 261208-1520, TP4).
  app.getHttpAdapter().getInstance().set('trust proxy', env.TRUST_PROXY);
  // Graceful shutdown on SIGTERM (deploy) and SIGINT (Ctrl+C) only (openspec change 261208-1518, GS1).
  app.enableShutdownHooks(['SIGTERM', 'SIGINT']);
  // First, so each response has X-Request-Id, also 413 and 429 (openspec change 261208-1521, RQ1).
  app.use(requestId());
  // Security headers (SEC-05.1, SEC-05.9, SEC-07.8) (openspec change 261207-1135, HH1).
  app.use(
    helmet({
      frameguard: { action: 'deny' },
      contentSecurityPolicy: {
        directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      },
    }),
  );
  // CORS: only the origin of the front app. The browser can read `Retry-After` and sends the
  // session cookie (openspec change 261223-1514, DS4).
  app.enableCors({
    origin: [env.CORS_ORIGIN],
    exposedHeaders: ['Retry-After'],
    credentials: true,
  });
}
