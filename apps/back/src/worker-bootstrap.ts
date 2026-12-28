import { Logger } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { parseEnv } from './common/config/env.js';
import { loadEnvFile } from './common/config/load-env-file.js';
import { createLogger } from './common/logging/create-logger.js';
import { WorkerModule } from './worker.module.js';

/**
 * Starts the worker: a NestJS application context with no HTTP server. A wrong env stops
 * the start before the context exists (SEC-07.3) (openspec change 261217-1319, JW1).
 */
export async function bootstrapWorker(): Promise<INestApplicationContext> {
  // apps/back/.env, in development only (openspec change 261223-1016, DE1).
  loadEnvFile();
  const env = parseEnv();
  // The handler list depends on the env (openspec change 261217-1325, SR5).
  const app = await NestFactory.createApplicationContext(
    WorkerModule.register(env),
    {
      logger: createLogger(env.LOG_FORMAT),
    },
  );
  // Graceful stop on SIGTERM (deploy) and SIGINT (Ctrl+C) only, as the back app (JW9).
  app.enableShutdownHooks(['SIGTERM', 'SIGINT']);
  await app.init();
  Logger.log('Worker is running', 'Bootstrap');
  return app;
}
