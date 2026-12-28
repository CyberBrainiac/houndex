import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaService } from './prisma.service.js';

// Unit tests of change 261217-1318. Names come from
// openspec/changes/261217-1318-database-access/specs/database/spec.md.

// The test reads the settings that PrismaPg gets. The client does not connect.
vi.mock('@prisma/adapter-pg', () => ({
  PrismaPg: vi.fn(function (this: Record<string, unknown>) {
    this.provider = 'postgres';
    this.adapterName = '@prisma/adapter-pg';
  }),
}));

const PrismaPgMock = vi.mocked(PrismaPg);

afterEach(() => {
  vi.unstubAllEnvs();
  PrismaPgMock.mockClear();
});

describe('Pool settings', () => {
  it('Pool gets the env settings', () => {
    vi.stubEnv('DATABASE_POOL_MAX', '7');

    new PrismaService();

    expect(PrismaPgMock).toHaveBeenCalledTimes(1);
    expect(PrismaPgMock.mock.calls[0][0]).toMatchObject({
      connectionString: process.env.DATABASE_URL,
      max: 7,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
    });
  });
});

describe('Statement timeout', () => {
  it('Pool sets the statement timeout', () => {
    new PrismaService();

    expect(PrismaPgMock.mock.calls[0][0]).toMatchObject({
      statement_timeout: 30000,
    });
  });
});

describe('Pool closes at the stop', () => {
  it('Stop closes the pool', async () => {
    const service = new PrismaService();
    const disconnect = vi
      .spyOn(service, '$disconnect')
      .mockResolvedValue(undefined);

    await service.onApplicationShutdown('SIGTERM');

    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
