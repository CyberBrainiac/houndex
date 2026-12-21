import { Module } from '@nestjs/common';
import type { DynamicModule, FactoryProvider, Type } from '@nestjs/common';
import { PgBoss } from 'pg-boss';
import type { JobHandler } from './job-handler.js';
import {
  JOB_HANDLERS,
  PG_BOSS_FACTORY,
  QueueService,
} from './queue.service.js';
import type { PgBossFactory } from './queue.service.js';

/**
 * An item of the handler list of worker.module.ts: a handler class, or a factory provider
 * when one class serves more than one queue (openspec change 261217-1319, JW2).
 */
export type JobHandlerProvider = Type<JobHandler> | FactoryProvider<JobHandler>;

const createPgBoss: PgBossFactory = (options) => new PgBoss(options);

@Module({})
export class QueueModule {
  /** The queue of the worker with its job handlers (JW2, JW3). */
  static forWorker(handlers: readonly JobHandlerProvider[]): DynamicModule {
    const tokens = handlers.map((h) =>
      typeof h === 'function' ? h : h.provide,
    );
    return {
      module: QueueModule,
      providers: [
        ...handlers,
        {
          provide: JOB_HANDLERS,
          useFactory: (...list: JobHandler[]) => list,
          inject: tokens,
        },
        { provide: PG_BOSS_FACTORY, useValue: createPgBoss },
        QueueService,
      ],
      exports: [QueueService],
    };
  }
}
