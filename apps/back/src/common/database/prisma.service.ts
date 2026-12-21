import { Injectable } from '@nestjs/common';
import type { OnApplicationShutdown } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import { parseEnv } from '../config/env.js';

/**
 * The one database client of a process (openspec change 261217-1318, DB5–DB7).
 * It does not connect at start: the pool opens a connection at the first query (DB6).
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnApplicationShutdown
{
  constructor() {
    const env = parseEnv();
    super({
      adapter: new PrismaPg({
        connectionString: env.DATABASE_URL,
        max: env.DATABASE_POOL_MAX,
        // The pg pool has no connect timeout by default, so a query could wait forever.
        connectionTimeoutMillis: 5000,
        idleTimeoutMillis: 30000,
        // Stops a runaway query (DB5).
        statement_timeout: 30000,
      }),
    });
  }

  /** Closes the pool after the last running request or job (DB7). */
  async onApplicationShutdown(_signal?: string): Promise<void> {
    await this.$disconnect();
  }
}
