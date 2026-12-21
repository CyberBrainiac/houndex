import { Inject, Injectable, Logger } from '@nestjs/common';
import type {
  BeforeApplicationShutdown,
  OnApplicationShutdown,
} from '@nestjs/common';

/** The name of the process in the stop log: `Back` or `Worker` (openspec change 261217-1319, JW10). */
export const PROCESS_NAME = Symbol('PROCESS_NAME');

/**
 * Logs the start and the end of a stop, so a normal stop is not read as a crash
 * (openspec change 261208-1518, GS2).
 */
@Injectable()
export class ShutdownLog
  implements BeforeApplicationShutdown, OnApplicationShutdown
{
  private readonly logger = new Logger('Shutdown');

  constructor(@Inject(PROCESS_NAME) private readonly name: string) {}

  beforeApplicationShutdown(signal?: string): void {
    this.logger.log(`${this.name} is stopping (${signal ?? 'app.close'})`);
  }

  onApplicationShutdown(_signal?: string): void {
    this.logger.log(`${this.name} stopped`);
  }
}
