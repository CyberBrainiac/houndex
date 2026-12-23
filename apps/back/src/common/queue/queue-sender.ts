import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import type { SendOptions } from 'pg-boss';
import { QueueService } from './queue.service.js';

/**
 * Sends a job to a queue, in the worker and in the API (openspec change 261217-1325, SR3, SR12).
 * A job handler injects it in place of QueueService: QueueService gets the list of the
 * handlers, so a handler that injects QueueService makes a dependency cycle.
 */
@Injectable()
export class QueueSender {
  constructor(private readonly moduleRef: ModuleRef) {}

  /** The ID of the new job, or null when the policy of the queue refused it. */
  send(
    queue: string,
    data: object,
    options?: SendOptions,
  ): Promise<string | null> {
    return this.moduleRef.get(QueueService).send(queue, data, options);
  }

  /** True when a job of the queue waits, runs or gets a retry (openspec change 261223-1300, MC8). */
  hasOpenJobs(queue: string): Promise<boolean> {
    return this.moduleRef.get(QueueService).hasOpenJobs(queue);
  }
}
