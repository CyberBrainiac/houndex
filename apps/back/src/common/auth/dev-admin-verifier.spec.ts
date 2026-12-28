import type { Request } from 'express';
import type { PrismaService } from '../database/prisma.service.js';
import { DevAdminVerifier } from './dev-admin-verifier.js';

// Unit test of the changes 261223-1259 and 261223-1514. Names come from
// openspec/specs/access-control/spec.md.

const TOKEN = 'a'.repeat(43);
const DEV_ADMIN = {
  id: '00000000-0000-0000-0000-000000000000',
  roles: ['admin'],
};

/** A request with only these headers. The names are in lower case. */
function requestWith(headers: Record<string, string>): Request {
  return {
    get: (name: string) => headers[name.toLowerCase()],
  } as unknown as Request;
}

function verifierWithFakeDatabase(): DevAdminVerifier {
  const createMany = vi.fn().mockResolvedValue({ count: 1 });
  return new DevAdminVerifier(TOKEN, {
    user: { createMany },
  } as unknown as PrismaService);
}

describe('Admin session in development', () => {
  it('Verifier gives the development admin', async () => {
    const user = await verifierWithFakeDatabase().verify(
      requestWith({ authorization: `Bearer ${TOKEN}` }),
    );

    expect(user).toEqual(DEV_ADMIN);
  });

  it('Cookie gives the development admin', async () => {
    const user = await verifierWithFakeDatabase().verify(
      requestWith({ cookie: `theme=dark; __Host-session=${TOKEN}` }),
    );

    expect(user).toEqual(DEV_ADMIN);
  });
});
