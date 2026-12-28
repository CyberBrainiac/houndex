import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { onResponseSent } from './helpers/on-response-sent.js';
import { ProbeController } from './helpers/probe.controller.js';
import { createTestApp } from './helpers/test-app.js';

// E2E test of change 261217-1318. Names come from
// openspec/changes/261217-1318-database-access/specs/database/spec.md.
// DATABASE_URL of vitest.config.e2e.ts points to the closed port 1.

let app: INestApplication<App> | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
  vi.restoreAllMocks();
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Start with no database', () => {
  it('Health route answers with no database', async () => {
    app = await createTestApp();

    await request(app.getHttpServer()).get('/health').expect(200);
  });

  it('No connection at start', async () => {
    const connect = vi.spyOn(PrismaService.prototype, '$connect');

    app = await createTestApp();

    expect(connect).not.toHaveBeenCalled();
  });
});

describe('Pool closes at the stop', () => {
  it('Pool closes after the running request', async () => {
    let disconnectedAt = 0;
    vi.spyOn(PrismaService.prototype, '$disconnect').mockImplementation(
      async () => {
        disconnectedAt = Date.now();
      },
    );
    const closing = await createTestApp({ controllers: [ProbeController] });
    await closing.listen(0, '127.0.0.1');
    const server = closing.getHttpServer() as unknown as Server;
    const { port } = server.address() as AddressInfo;
    let sentAt = 0;
    onResponseSent(closing, () => {
      sentAt = Date.now();
    });
    const response = fetch(`http://127.0.0.1:${port}/probe/slow`).then(
      (res) => res.status,
    );

    await wait(50);
    await closing.close();

    expect(await response).toBe(200);
    expect(sentAt).toBeGreaterThan(0);
    expect(disconnectedAt).toBeGreaterThanOrEqual(sentAt);
  });
});
