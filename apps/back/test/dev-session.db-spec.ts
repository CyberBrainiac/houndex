import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { ProbeController } from './helpers/probe.controller.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261223-1514. Names come from
// openspec/specs/access-control/spec.md.
// The app has its own verifier, with no mock.

const TOKEN = 'a'.repeat(43);
const COOKIE = `__Host-session=${TOKEN}`;

let prisma: PrismaService;
let app: INestApplication<App>;

beforeAll(async () => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('DEV_ADMIN_TOKEN', TOKEN);
  prisma = new PrismaService();
  app = await createTestApp({ controllers: [ProbeController] });
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE app_user CASCADE`;
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  vi.unstubAllEnvs();
});

function getMe() {
  return request(app.getHttpServer()).get('/me').set('Cookie', COOKIE);
}

describe('Admin session in development', () => {
  it('Token opens an admin route in development', async () => {
    await request(app.getHttpServer())
      .get('/probe/admin')
      .set('Authorization', `Bearer ${TOKEN}`)
      .expect(200);
  });

  it('Development admin has an account', async () => {
    for (const res of [await getMe(), await getMe()]) {
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        name: 'Developer',
        email: 'developer@houndex.example',
        roles: ['admin'],
      });
    }
    expect(await prisma.user.count()).toBe(1);
  });

  it('Account comes back after its deletion', async () => {
    await request(app.getHttpServer())
      .delete('/me')
      .set('Cookie', COOKIE)
      .expect(204);

    await getMe().expect(200);
  });
});
