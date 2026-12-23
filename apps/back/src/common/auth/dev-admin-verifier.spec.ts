import type { Request } from 'express';
import { DevAdminVerifier } from './dev-admin-verifier.js';

// Unit test of change 261223-1259. Names come from
// openspec/specs/access-control/spec.md.

const TOKEN = 'a'.repeat(43);

/** A request with only the `Authorization` header. */
function requestWith(authorization?: string): Request {
  return {
    get: (name: string) =>
      name.toLowerCase() === 'authorization' ? authorization : undefined,
  } as unknown as Request;
}

describe('Admin session in development', () => {
  it('Verifier gives the development admin', async () => {
    const verifier = new DevAdminVerifier(TOKEN);

    const user = await verifier.verify(requestWith(`Bearer ${TOKEN}`));

    expect(user).toEqual({
      id: '00000000-0000-0000-0000-000000000000',
      roles: ['admin'],
    });
  });
});
