import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { parseEnv } from '../../src/common/config/env.js';
import type { JobHandler } from '../../src/common/queue/job-handler.js';
import {
  JOB_HANDLERS,
  PG_BOSS_FACTORY,
} from '../../src/common/queue/queue.service.js';
import { WorkerModule } from '../../src/worker.module.js';

/** The handlers of worker.module.ts and the module to close after the test. */
export interface WorkerHandlers {
  readonly handlers: readonly JobHandler[];
  readonly moduleRef: TestingModule;
}

/**
 * Builds the handlers of worker.module.ts with the env of the test and a fake pg-boss:
 * compile() starts no pg-boss and sends no query (openspec change 261217-1357).
 */
export async function buildWorkerHandlers(): Promise<WorkerHandlers> {
  const fakeBoss = { on: vi.fn(), stop: vi.fn(async () => undefined) };
  const moduleRef = await Test.createTestingModule({
    imports: [WorkerModule.register(parseEnv())],
  })
    .overrideProvider(PG_BOSS_FACTORY)
    .useValue(() => fakeBoss)
    .compile();
  const handlers = moduleRef.get<readonly JobHandler[]>(JOB_HANDLERS, {
    strict: false,
  });
  return { handlers, moduleRef };
}
