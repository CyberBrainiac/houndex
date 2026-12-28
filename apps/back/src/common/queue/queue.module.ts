import { Module } from '@nestjs/common';
import type {
  DynamicModule,
  FactoryProvider,
  ModuleMetadata,
  Type,
} from '@nestjs/common';
import { PgBoss } from 'pg-boss';
import type { JobHandler, QueueDefinition } from './job-handler.js';
import { QueueSender } from './queue-sender.js';
import {
  JOB_HANDLERS,
  PG_BOSS_FACTORY,
  QUEUE_ROLE,
  QueueService,
} from './queue.service.js';
import type { PgBossFactory, QueueRole } from './queue.service.js';

/**
 * An item of the handler list of worker.module.ts: a handler class, or a factory provider
 * when one class serves more than one queue (openspec change 261217-1319, JW2).
 */
export type JobHandlerProvider = Type<JobHandler> | FactoryProvider<JobHandler>;

const createPgBoss: PgBossFactory = (options) => new PgBoss(options);

@Module({})
export class QueueModule {
  /**
   * The queue of the worker with its job handlers (JW2, JW3). `imports` gives the modules
   * whose providers the handlers inject (openspec change 261217-1325, SR5).
   */
  static forWorker(
    handlers: readonly JobHandlerProvider[],
    imports: ModuleMetadata['imports'] = [],
  ): DynamicModule {
    const tokens = handlers.map((h) =>
      typeof h === 'function' ? h : h.provide,
    );
    return {
      module: QueueModule,
      imports,
      providers: [
        ...handlers,
        {
          provide: JOB_HANDLERS,
          useFactory: (...list: JobHandler[]) => list,
          inject: tokens,
        },
        { provide: PG_BOSS_FACTORY, useValue: createPgBoss },
        QueueService,
        QueueSender,
      ],
      exports: [QueueService, QueueSender],
    };
  }

  /**
   * The send-only queue of the API: no worker, no schedule, no connection until the first
   * send. It makes the given queues when they are missing (openspec change 261217-1325, SR12).
   */
  static forApi(queues: readonly QueueDefinition[]): DynamicModule {
    const role: QueueRole = { role: 'api', queues };
    return {
      module: QueueModule,
      providers: [
        { provide: JOB_HANDLERS, useValue: [] },
        { provide: QUEUE_ROLE, useValue: role },
        { provide: PG_BOSS_FACTORY, useValue: createPgBoss },
        QueueService,
        QueueSender,
      ],
      exports: [QueueSender],
    };
  }
}
